from flask import Flask, render_template, request, redirect, url_for, flash,jsonify,make_response
from flask_cors import CORS
from extensions import db
from models import User, Transaction
from werkzeug.security import generate_password_hash, check_password_hash
from flask_login import LoginManager, login_user, login_required, logout_user, current_user
from datetime import datetime
import csv
import io
import secrets
from PIL import Image # This is from the Pillow library we installed
from forms import RegistrationForm, LoginForm
from sqlalchemy import func
from xhtml2pdf import pisa
from io import BytesIO
import os
from dotenv import load_dotenv # Import this

load_dotenv() # Load the variables from .env file

app = Flask(__name__)
# Allow React (running on localhost:5173) to talk to us. 
# supports_credentials=True is CRITICAL for login cookies to work!
CORS(app, origins=["http://localhost:5173"], supports_credentials=True)

# Change this line to use the environment variable
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY') 

# Fallback just in case .env is missing (optional but safe)
if not app.config['SECRET_KEY']:
    app.config['SECRET_KEY'] = 'dev_fallback_key_do_not_use_in_production'

app = Flask(__name__)
app.config['SECRET_KEY'] = 'parth_secret_key'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///finance.db'

db.init_app(app)

# --- Add Login Manager Setup ---
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# --- Routes ---

@app.route('/register', methods=['POST']) # API only needs POST usually
def register():
    data = request.get_json() # <--- Get data sent by React
    
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')

    if User.query.filter_by(email=email).first():
        return jsonify({"message": "Email already registered!", "status": "error"}), 400

    hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
    new_user = User(username=username, email=email, password=hashed_password)

    try:
        db.session.add(new_user)
        db.session.commit()
        return jsonify({"message": "Account created! Please login.", "status": "success"}), 201
    except:
        return jsonify({"message": "Error creating account.", "status": "error"}), 500


@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    user = User.query.filter_by(email=email).first()

    if user and check_password_hash(user.password, password):
        login_user(user) # This sets the cookie session
        return jsonify({
            "message": "Login Successful!",
            "status": "success",
            "user": {"username": user.username, "email": user.email}
        }), 200
    else:
        return jsonify({"message": "Login Failed. Check credentials.", "status": "error"}), 401


@app.route('/dashboard')
@login_required 
def dashboard():
    # 1. Get Search Query & Page Number
    query = request.args.get('q')
    start_date_str = request.args.get('start_date') 
    end_date_str = request.args.get('end_date')
    page = request.args.get('page', 1, type=int)
    per_page = 10 

    # 2. Build the Base Query (Filters apply to everything)
    # We use this 'base_query' object to build other queries
    base_query = Transaction.query.filter_by(user_id=current_user.id)

    # 3. Apply Search Filters
    if query:
        base_query = base_query.filter(
            (Transaction.category.contains(query)) | 
            (Transaction.type.contains(query))
        )

    if start_date_str:
        start_date = datetime.strptime(start_date_str, '%Y-%m-%d')
        base_query = base_query.filter(Transaction.date_posted >= start_date)

    if end_date_str:
        end_date = datetime.strptime(end_date_str, '%Y-%m-%d')
        base_query = base_query.filter(Transaction.date_posted <= end_date)    
    
    # --- PERFORMANCE OPTIMIZATION START ---
    
    # 4. Calculate Totals using SQL (Fast!) ⚡
    # Instead of looping in Python, we ask the DB for the SUM directly.
    
    # Calculate Total Income
    total_income = base_query.filter_by(type='Income')\
        .with_entities(func.sum(Transaction.amount)).scalar() or 0

    # Calculate Total Expense
    total_expense = base_query.filter_by(type='Expense')\
        .with_entities(func.sum(Transaction.amount)).scalar() or 0

    balance = total_income - total_expense

    # 5. Get Data for Pie Chart (Group by Category) 🥧
    # SQL: SELECT category, SUM(amount) FROM transaction WHERE type='Expense' GROUP BY category
    expense_groups = base_query.filter_by(type='Expense')\
        .with_entities(Transaction.category, func.sum(Transaction.amount))\
        .group_by(Transaction.category).all()
    
    labels = [row[0] for row in expense_groups]
    values = [row[1] for row in expense_groups]

    # 6. Get Data for Trend Chart (Group by Date) 📈
    # SQL: SELECT DATE(date_posted), SUM(amount) ... GROUP BY DATE(date_posted)
    # Note: func.date() works for SQLite.
    trend_groups = base_query.filter_by(type='Expense')\
        .with_entities(func.date(Transaction.date_posted), func.sum(Transaction.amount))\
        .group_by(func.date(Transaction.date_posted))\
        .order_by(func.date(Transaction.date_posted)).all()

    trend_labels = [row[0] for row in trend_groups]
    trend_values = [row[1] for row in trend_groups]
    
    # --- PERFORMANCE OPTIMIZATION END ---

    # 7. Get Pagination for the Table
    pagination = base_query.order_by(Transaction.date_posted.desc()).paginate(page=page, per_page=per_page)

    return jsonify({
        "username": current_user.username,
        "balance": balance,
        "total_income": total_income,
        "total_expense": total_expense,
        
        # Chart Data
        "expense_chart": {
            "labels": labels,
            "values": values
        },
        "trend_chart": {
            "labels": trend_labels,
            "values": trend_values
        },

        # Transaction List (Convert objects to dictionaries)
        "transactions": [{
            "id": t.id,
            "amount": t.amount,
            "category": t.category,
            "type": t.type,
            "date": t.date_posted.strftime('%Y-%m-%d')
        } for t in pagination.items],
        
        "pagination": {
            "current_page": pagination.page,
            "total_pages": pagination.pages
        }
    })

# --- Helper Function to Save Image ---
def save_picture(form_picture):
    # 1. Generate a random name (to prevent filename collisions)
    random_hex = secrets.token_hex(8)
    _, f_ext = os.path.splitext(form_picture.filename)
    picture_fn = random_hex + f_ext
    
    # 2. Define the folder path
    folder_path = os.path.join(app.root_path, 'static', 'profile_pics')

    #  Create the folder if it doesn't exist 
    if not os.path.exists(folder_path):
        os.makedirs(folder_path)

    # 3. Set the full path where image will be saved
    picture_path = os.path.join(folder_path, picture_fn)

    # 4. Resize image (Optional, but good for speed)
    output_size = (150, 150)
    i = Image.open(form_picture)
    i.thumbnail(output_size)
    
    # 5. Save it
    i.save(picture_path)

    return picture_fn

@app.route('/profile', methods=['GET', 'POST'])
@login_required
def profile():
    # Case 1: Fetch Profile Stats (GET)
    if request.method == 'GET':
        user_transactions = Transaction.query.filter_by(user_id=current_user.id).all()
        total_income = sum(t.amount for t in user_transactions if t.type == 'Income')
        total_expense = sum(t.amount for t in user_transactions if t.type == 'Expense')
        balance = total_income - total_expense
        
        image_file = url_for('static', filename='profile_pics/' + current_user.image_file)

        return jsonify({
            "username": current_user.username,
            "email": current_user.email,
            "image_file": image_file, # URL to the image
            "stats": {
                "total_tx": len(user_transactions),
                "total_income": total_income,
                "total_expense": total_expense,
                "balance": balance
            }
        })

    # Case 2: Update Profile (POST)
    if request.method == 'POST':
        # NOTE: React must send data as 'FormData', not JSON, for file uploads to work here.
        new_username = request.form.get('username')
        new_email = request.form.get('email')
        
        if 'profile_pic' in request.files:
            file = request.files['profile_pic']
            if file.filename != '':
                picture_file = save_picture(file)
                current_user.image_file = picture_file

        current_user.username = new_username
        current_user.email = new_email

        if request.form.get('password'):
            hashed_password = generate_password_hash(request.form.get('password'), method='pbkdf2:sha256')
            current_user.password = hashed_password

        try:
            db.session.commit()
            return jsonify({"message": "Profile Updated!", "status": "success"}), 200
        except:
            db.session.rollback()
            return jsonify({"message": "Username or Email already taken.", "status": "error"}), 400

@app.route('/add', methods=['POST'])
@login_required
def add_transaction():
    try:
        data = request.get_json() # Get data from React
        
        amount = data.get('amount')
        category = data.get('category').strip().title()
        type = data.get('type')
        date_str = data.get('date')

        if date_str:
            date_posted = datetime.strptime(date_str, '%Y-%m-%d')
        else:
            date_posted = datetime.utcnow()

        new_transaction = Transaction(
            amount=amount, 
            category=category, 
            type=type, 
            date_posted=date_posted, 
            author=current_user
        )

        db.session.add(new_transaction)
        db.session.commit()
        
        return jsonify({"message": "Transaction Added!", "status": "success"}), 201
    except Exception as e:
        return jsonify({"message": f"Error: {str(e)}", "status": "error"}), 500


@app.route('/delete/<int:id>', methods=['POST'])
@login_required
def delete_transaction(id):
    transaction = Transaction.query.get_or_404(id)
    
    if transaction.author != current_user:
        return jsonify({"message": "Unauthorized action", "status": "error"}), 403

    db.session.delete(transaction)
    db.session.commit()
    
    return jsonify({"message": "Transaction Deleted!", "status": "success"}), 200

@app.route('/edit/<int:id>', methods=['GET', 'POST'])
@login_required
def edit_transaction(id):
    transaction = Transaction.query.get_or_404(id)

    if transaction.author != current_user:
        return jsonify({"message": "Unauthorized", "status": "error"}), 403

    # Case 1: React is asking for the old data (GET)
    if request.method == 'GET':
        return jsonify({
            "id": transaction.id,
            "amount": transaction.amount,
            "category": transaction.category,
            "type": transaction.type,
            "date": transaction.date_posted.strftime('%Y-%m-%d')
        })

    # Case 2: React is sending updates (POST)
    if request.method == 'POST':
        data = request.get_json()
        
        transaction.amount = data.get('amount')
        transaction.category = data.get('category').strip().title()
        transaction.type = data.get('type')
        # Optional: Allow date update too if you want
        if data.get('date'):
             transaction.date_posted = datetime.strptime(data.get('date'), '%Y-%m-%d')

        db.session.commit()
        return jsonify({"message": "Transaction Updated!", "status": "success"}), 200

@app.route('/export')
@login_required
def export_data():
    # 1. Fetch ALL transactions for the current user
    transactions = Transaction.query.filter_by(user_id=current_user.id).order_by(Transaction.date_posted.desc()).all()

    # 2. Create the CSV Data in memory
    si = io.StringIO()
    cw = csv.writer(si)
    
    # Write the Header row
    cw.writerow(['Date', 'Category', 'Type', 'Amount'])

    # Write the Data rows
    for t in transactions:
        cw.writerow([
            t.date_posted.strftime('%Y-%m-%d'),
            t.category,
            t.type,
            t.amount
        ])

    # 3. Create a Response object that acts like a file
    output = make_response(si.getvalue())
    output.headers["Content-Disposition"] = "attachment; filename=my_finance_report.csv"
    output.headers["Content-type"] = "text/csv"
    
    return output

# Add imports at the top
from xhtml2pdf import pisa
from io import BytesIO


@app.route('/export_pdf')
@login_required
def export_pdf():
    # 1. Get ALL transactions
    transactions = Transaction.query.filter_by(user_id=current_user.id)\
        .order_by(Transaction.date_posted.desc()).all()
    
    # --- FIX: Helper Class to Clean Data ---
    class PDFTransaction:
        def __init__(self, t):
            self.date_posted = t.date_posted
            self.type = t.type
            self.amount = t.amount
            # This magic line removes Emojis (keeps only English text)
            self.category = t.category.encode('ascii', 'ignore').decode('ascii')

    # Convert original transactions to "Clean" transactions
    clean_transactions = [PDFTransaction(t) for t in transactions]
    # ---------------------------------------

    # 2. Calculate Balance
    income = sum(t.amount for t in transactions if t.type == 'Income')
    expense = sum(t.amount for t in transactions if t.type == 'Expense')
    balance = income - expense

    # 3. Render HTML (Pass the CLEAN list now)
    html = render_template('pdf_report.html', 
                           transactions=clean_transactions, 
                           balance=balance,
                           name=current_user.username,
                           date=datetime.now().strftime('%Y-%m-%d'))
    
    # 4. Convert HTML to PDF
    pdf_file = BytesIO()
    pisa_status = pisa.CreatePDF(BytesIO(html.encode('utf-8')), dest=pdf_file)

    if pisa_status.err:
        return "Error creating PDF", 500

    # 5. Return PDF
    response = make_response(pdf_file.getvalue())
    response.headers['Content-Type'] = 'application/pdf'
    response.headers['Content-Disposition'] = 'attachment; filename=finance_report.pdf'
    return response

@app.route('/logout', methods=['POST']) # Changed to POST for security
@login_required
def logout():
    logout_user()
    return jsonify({"message": "Logged out successfully", "status": "success"})

# --- Main Execution Block ---
if __name__ == '__main__':
    with app.app_context():
        db.create_all() # This creates the tables if they don't exist
    app.run(debug=True)