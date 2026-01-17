from flask import Flask, render_template, request, jsonify, make_response, url_for
from flask_cors import CORS
from extensions import db
from models import User, Transaction
from werkzeug.security import generate_password_hash, check_password_hash
from flask_login import LoginManager, login_user, login_required, logout_user, current_user
from datetime import datetime
from sqlalchemy import func
import secrets
import os
from PIL import Image
from xhtml2pdf import pisa  
import csv
import io
from io import BytesIO     
from dotenv import load_dotenv

load_dotenv() # Load env variables

app = Flask(__name__)

# --- 1. CONFIGURATION ---
# Use environment variable for secret key (Secure!)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY') 
if not app.config['SECRET_KEY']:
    app.config['SECRET_KEY'] = 'parth_secret_key' # Fallback for dev

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///finance.db'

# --- 2. ENABLE CORS ---
# Allows React (Port 5173) to talk to Flask
CORS(app, origins=["http://localhost:5173"], supports_credentials=True)

db.init_app(app)

# --- 3. LOGIN SETUP ---
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

# BLOCK to handle Unauthorized access for APIs
@login_manager.unauthorized_handler
def unauthorized():
    return jsonify({"message": "Unauthorized", "status": "error"}), 401

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# --- HELPER: Save Profile Picture ---
def save_picture(form_picture):
    random_hex = secrets.token_hex(8)
    _, f_ext = os.path.splitext(form_picture.filename)
    picture_fn = random_hex + f_ext
    folder_path = os.path.join(app.root_path, 'static', 'profile_pics')
    
    if not os.path.exists(folder_path):
        os.makedirs(folder_path)

    picture_path = os.path.join(folder_path, picture_fn)
    output_size = (150, 150)
    i = Image.open(form_picture)
    i.thumbnail(output_size)
    i.save(picture_path)
    return picture_fn

# =========================================
#             API ROUTES 🚀
# =========================================

@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()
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
        login_user(user)
        return jsonify({
            "message": "Login Successful!",
            "status": "success",
            "user": {"username": user.username, "email": user.email}
        }), 200
    else:
        return jsonify({"message": "Login Failed. Check credentials.", "status": "error"}), 401

@app.route('/dashboard', methods=['GET'])
@login_required 
def dashboard():
    page = request.args.get('page', 1, type=int)
    per_page = 10 
    
    # 1. Start with base query for current user
    base_query = Transaction.query.filter_by(user_id=current_user.id)
    
    # 2. Apply Filters (This is the logic you were missing!)
    search_query = request.args.get('q')
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')

    if search_query:
        # ilike allows case-insensitive search (e.g., "food" finds "Food")
        base_query = base_query.filter(Transaction.category.ilike(f'%{search_query}%'))
    
    if start_date:
        base_query = base_query.filter(Transaction.date_posted >= datetime.strptime(start_date, '%Y-%m-%d'))
        
    if end_date:
        base_query = base_query.filter(Transaction.date_posted <= datetime.strptime(end_date, '%Y-%m-%d'))

    # 3. Calculate Totals (on the filtered data)
    total_income = base_query.filter_by(type='Income').with_entities(func.sum(Transaction.amount)).scalar() or 0
    total_expense = base_query.filter_by(type='Expense').with_entities(func.sum(Transaction.amount)).scalar() or 0
    balance = total_income - total_expense

    # 4. Chart Data
    expense_groups = base_query.filter_by(type='Expense').with_entities(Transaction.category, func.sum(Transaction.amount)).group_by(Transaction.category).all()
    labels = [row[0] for row in expense_groups]
    values = [row[1] for row in expense_groups]

    trend_groups = base_query.filter_by(type='Expense').with_entities(func.date(Transaction.date_posted), func.sum(Transaction.amount)).group_by(func.date(Transaction.date_posted)).order_by(func.date(Transaction.date_posted)).all()
    trend_labels = [row[0] for row in trend_groups]
    trend_values = [row[1] for row in trend_groups]

    # 5. Pagination
    pagination = base_query.order_by(Transaction.date_posted.desc()).paginate(page=page, per_page=per_page)

    return jsonify({
        "username": current_user.username,
        "balance": float(balance),
        "total_income": float(total_income),
        "total_expense": float(total_expense),
        "transactions": [{
            "id": t.id,
            "amount": float(t.amount),
            "category": t.category,
            "type": t.type,
            "date": t.date_posted.strftime('%Y-%m-%d')
        } for t in pagination.items],
        "pagination": {
            "current_page": pagination.page,
            "total_pages": pagination.pages
        },
        "expense_chart": { "labels": labels, "values": values },
        "trend_chart": { "labels": trend_labels, "values": trend_values }
    })

@app.route('/add', methods=['POST'])
@login_required
def add_transaction():
    try:
        data = request.get_json()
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
        return jsonify({"message": "Unauthorized", "status": "error"}), 403

    db.session.delete(transaction)
    db.session.commit()
    return jsonify({"message": "Deleted!", "status": "success"}), 200

@app.route('/edit/<int:id>', methods=['GET', 'POST'])
@login_required
def edit_transaction(id):
    transaction = Transaction.query.get_or_404(id)
    if transaction.author != current_user:
        return jsonify({"message": "Unauthorized", "status": "error"}), 403

    if request.method == 'GET':
        return jsonify({
            "id": transaction.id,
            "amount": float(transaction.amount),
            "category": transaction.category,
            "type": transaction.type,
            "date": transaction.date_posted.strftime('%Y-%m-%d')
        })

    if request.method == 'POST':
        data = request.get_json()
        transaction.amount = data.get('amount')
        transaction.category = data.get('category').strip().title()
        transaction.type = data.get('type')
        if data.get('date'):
             transaction.date_posted = datetime.strptime(data.get('date'), '%Y-%m-%d')

        db.session.commit()
        return jsonify({"message": "Transaction Updated!", "status": "success"}), 200

@app.route('/profile', methods=['GET', 'POST'])
@login_required
def profile():
    if request.method == 'GET':
        user_transactions = Transaction.query.filter_by(user_id=current_user.id).all()
        total_income = sum(t.amount for t in user_transactions if t.type == 'Income')
        total_expense = sum(t.amount for t in user_transactions if t.type == 'Expense')
        balance = total_income - total_expense
        
        image_file = current_user.image_file
        
        return jsonify({
            "username": current_user.username,
            "email": current_user.email,
            "image_file": image_file,
            "stats": {
                "total_tx": len(user_transactions),
                "total_income": float(total_income),
                "total_expense": float(total_expense),
                "balance": float(balance)
            }
        })

    if request.method == 'POST':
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

@app.route('/export_pdf')
@login_required
def export_pdf():
    transactions = Transaction.query.filter_by(user_id=current_user.id)\
        .order_by(Transaction.date_posted.desc()).all()
    
    class PDFTransaction:
        def __init__(self, t):
            self.date_posted = t.date_posted
            self.type = t.type
            self.amount = t.amount
            self.category = t.category.encode('ascii', 'ignore').decode('ascii')

    clean_transactions = [PDFTransaction(t) for t in transactions]
    
    income = sum(t.amount for t in transactions if t.type == 'Income')
    expense = sum(t.amount for t in transactions if t.type == 'Expense')
    balance = income - expense

    html = render_template('pdf_report.html', 
                           transactions=clean_transactions, 
                           balance=balance,
                           name=current_user.username,
                           date=datetime.now().strftime('%Y-%m-%d'))
    
    pdf_file = BytesIO()
    pisa_status = pisa.CreatePDF(BytesIO(html.encode('utf-8')), dest=pdf_file)

    if pisa_status.err:
        return "Error creating PDF", 500

    response = make_response(pdf_file.getvalue())
    response.headers['Content-Type'] = 'application/pdf'
    response.headers['Content-Disposition'] = 'attachment; filename=finance_report.pdf'
    return response

@app.route('/export_excel')
@login_required
def export_excel():
    # 1. Fetch user transactions
    transactions = Transaction.query.filter_by(user_id=current_user.id)\
        .order_by(Transaction.date_posted.desc()).all()

    # 2. Create a memory buffer for the CSV
    output = io.StringIO()
    writer = csv.writer(output)

    # 3. Write the Header Row
    writer.writerow(['Date', 'Category', 'Type', 'Amount'])

    # 4. Write Data Rows
    for t in transactions:
        writer.writerow([
            t.date_posted.strftime('%Y-%m-%d'), 
            t.category, 
            t.type, 
            t.amount
        ])

    # 5. Prepare the response
    output.seek(0)
    response = make_response(output.getvalue())
    response.headers["Content-Disposition"] = "attachment; filename=finance_data.csv"
    response.headers["Content-type"] = "text/csv"
    
    return response

@app.route('/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify({"message": "Logged out", "status": "success"})

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)