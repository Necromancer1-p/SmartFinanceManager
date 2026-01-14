from flask import Flask, render_template, request, redirect, url_for, flash
from extensions import db
from models import User, Transaction
from werkzeug.security import generate_password_hash, check_password_hash
from flask_login import LoginManager, login_user, login_required, logout_user, current_user
from datetime import datetime
import csv
import io
from flask import make_response
import secrets
from PIL import Image # This is from the Pillow library we installed
from forms import RegistrationForm, LoginForm
import os
from dotenv import load_dotenv # Import this

load_dotenv() # Load the variables from .env file

app = Flask(__name__)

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
@app.route('/')
def home():
    return render_template('home.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    form = RegistrationForm()
    if form.validate_on_submit(): # This handles the POST and Validation automatically!
        # Check if user exists
        user_exists = User.query.filter_by(email=form.email.data).first()
        if user_exists:
            flash('Email already registered! Try logging in.', 'danger')
            return redirect(url_for('register'))

        hashed_password = generate_password_hash(form.password.data, method='pbkdf2:sha256')
        new_user = User(username=form.username.data, email=form.email.data, password=hashed_password)
        
        try:
            db.session.add(new_user)
            db.session.commit()
            flash('Account created successfully! Please Login.', 'success')
            return redirect(url_for('login'))
        except:
            flash('Error creating account.', 'danger')
            
    return render_template('register.html', form=form)

@app.route('/login', methods=['GET', 'POST'])
def login():
    form = LoginForm()
    if form.validate_on_submit():
        user = User.query.filter_by(email=form.email.data).first()
        if user and check_password_hash(user.password, form.password.data):
            login_user(user)
            flash('Login Successful! Welcome back.', 'success')
            return redirect(url_for('dashboard')) 
        else:
            flash('Login failed. Check email and password.', 'danger')
            
    return render_template('login.html', form=form)


@app.route('/dashboard')
@login_required 
def dashboard():
    # 1. Get Search Query & Page Number
    query = request.args.get('q')
    start_date_str = request.args.get('start_date') 
    end_date_str = request.args.get('end_date')
    page = request.args.get('page', 1, type=int)
    per_page = 10 

    # 2. Base Query
    sql_query = Transaction.query.filter_by(user_id=current_user.id)

    # 3. Apply Search Filter
    if query:
        sql_query = sql_query.filter(
            (Transaction.category.contains(query)) | 
            (Transaction.type.contains(query))
        )

    if start_date_str:
        # Convert string '2025-01-01' to datetime object
        start_date = datetime.strptime(start_date_str, '%Y-%m-%d')
        sql_query = sql_query.filter(Transaction.date_posted >= start_date)

    if end_date_str:
        # Convert string to datetime object
        end_date = datetime.strptime(end_date_str, '%Y-%m-%d')
        # We add '23:59:59' logic indirectly or just use date, 
        # but simple comparison works for now.
        sql_query = sql_query.filter(Transaction.date_posted <= end_date)    
    
    # QUERY 1: Get ALL transactions for the Chart & Balance (No limit!)
    all_transactions = sql_query.order_by(Transaction.date_posted.desc()).all()

    # QUERY 2: Get ONLY 10 transactions for the Table
    pagination = sql_query.order_by(Transaction.date_posted.desc()).paginate(page=page, per_page=per_page)


    # 4. Calculate Balance & Charts using 'all_transactions' (NOT pagination)
    total_income = sum(t.amount for t in all_transactions if t.type == 'Income')
    total_expense = sum(t.amount for t in all_transactions if t.type == 'Expense')
    balance = total_income - total_expense

    expense_data = {}
    trend_data = {}
 
    
    for t in all_transactions: 
        if t.type == 'Expense':
            # 1. Existing Pie Chart Logic
            if t.category in expense_data:
                expense_data[t.category] += t.amount
            else:
                expense_data[t.category] = t.amount
            
            # 2. ROBUST Line Chart Logic (Fixes the 500 Error)
            try:
                if isinstance(t.date_posted, str):
                    # If it's a string (e.g., '2026-01-14'), just use it directly!
                    # But we take only first 10 chars just in case it has time info
                    date_str = t.date_posted[:10] 
                else:
                    # If it's a proper datetime object, format it
                    date_str = t.date_posted.strftime('%Y-%m-%d')
                
                trend_data[date_str] = trend_data.get(date_str, 0) + t.amount
            except Exception as e:
                print(f"Skipping bad date for transaction {t.id}: {e}")
                continue

    # # 2. For Line Chart (Date) 
    # date_str = t.date_posted.strftime('%Y-%m-%d')
    # trend_data[date_str] = trend_data.get(date_str, 0) + t.amount            
    
    labels = list(expense_data.keys())
    values = list(expense_data.values())

    # Prepare Data for Line Chart (Sort by Date: Oldest -> Newest) 
    sorted_trend_dates = sorted(trend_data.keys())
    trend_values = [trend_data[d] for d in sorted_trend_dates]
    
    # 5. Send data to HTML
    return render_template('dashboard.html', 
                           name=current_user.username, 
                           transactions=pagination, # Send the 10 rows for the table
                           balance=balance,         # Send the correct balance
                           labels=labels,           # Send the correct chart data
                           values=values,
                           trend_labels=sorted_trend_dates, # <--- PASS TO HTML
                           trend_values=trend_values,       # <--- PASS TO HTML
                           total_income=total_income,  
                           total_expense=total_expense)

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
    if request.method == 'POST':
        # 1. Get data from form
        new_username = request.form.get('username')
        new_email = request.form.get('email')
        new_password = request.form.get('password')
        
        # 2. Check for Profile Picture Upload (NEW LOGIC) 📸
        if 'profile_pic' in request.files:
            file = request.files['profile_pic']
            if file.filename != '':
                picture_file = save_picture(file)
                current_user.image_file = picture_file # Save filename to DB

        # 3. Update basic info
        current_user.username = new_username
        current_user.email = new_email

        # 4. Update Password (if provided)
        if new_password:
            hashed_password = generate_password_hash(new_password, method='pbkdf2:sha256')
            current_user.password = hashed_password

        # 5. Save changes
        try:
            db.session.commit()
            flash('Profile updated successfully!', 'success')
            return redirect(url_for('profile'))
        except:
            db.session.rollback()
            flash('Error! That username or email is already taken.', 'danger')

    # Stats Calculation
    user_transactions = Transaction.query.filter_by(user_id=current_user.id).all()
    total_tx = len(user_transactions)
    total_income = sum(t.amount for t in user_transactions if t.type == 'Income')
    total_expense = sum(t.amount for t in user_transactions if t.type == 'Expense')
    balance = total_income - total_expense

    # Determine Image URL (Custom or Default)
    # If image_file is 'default.jpg', we can still use the UI Avatars API as a fallback if the file doesn't exist,
    # or just rely on the static file logic. 
    # Let's keep your logic flexible in the HTML.
    
    image_file = url_for('static', filename='profile_pics/' + current_user.image_file)

    return render_template('profile.html', 
                           user=current_user, 
                           image_file=image_file, # Pass this to HTML
                           total_tx=total_tx, 
                           total_income=total_income, 
                           total_expense=total_expense, 
                           balance=balance)

@app.route('/add', methods=['GET', 'POST'])
@login_required
def add_transaction():
    if request.method == 'POST':
        amount = request.form.get('amount')
        category = request.form.get('category')
        type = request.form.get('type')
        date_str = request.form.get('date') # 1. Get the date string

        # 2. Convert to Python Date object
        if date_str:
            date_posted = datetime.strptime(date_str, '%Y-%m-%d')
        else:
            date_posted = datetime.utcnow()

        # Create the transaction object
        new_transaction = Transaction(
            amount=amount, 
            category=category, 
            type=type, 
            date_posted=date_posted, # <--- Save the CONVERTED date here
            author=current_user
        )

        # Save to DB
        db.session.add(new_transaction)
        db.session.commit()
        
        flash('Transaction Added Successfully!', 'success')
        return redirect(url_for('dashboard'))

    return render_template('add_transaction.html')


@app.route('/delete/<int:id>', methods=['POST'])
@login_required
def delete_transaction(id):
    # 1. Get the transaction by ID (or show 404 error if not found)
    transaction = Transaction.query.get_or_404(id)
    
    # 2. Security Check: Ensure the user actually owns this transaction!
    if transaction.author != current_user:
        flash('You cannot delete someone else\'s transaction!', 'danger')
        return redirect(url_for('dashboard'))

    # 3. Delete it
    db.session.delete(transaction)
    db.session.commit()
    
    flash('Transaction Deleted!', 'info')
    return redirect(url_for('dashboard'))

@app.route('/edit/<int:id>', methods=['GET', 'POST'])
@login_required
def edit_transaction(id):
    # 1. Fetch the transaction
    transaction = Transaction.query.get_or_404(id)

    # 2. Security Check (Ensure user owns it)
    if transaction.author != current_user:
        flash('You cannot edit this transaction!', 'danger')
        return redirect(url_for('dashboard'))

    # 3. Process the Edit Form
    if request.method == 'POST':
        transaction.amount = request.form.get('amount')
        transaction.category = request.form.get('category')
        transaction.type = request.form.get('type')

        db.session.commit()
        flash('Transaction Updated Successfully!', 'success')
        return redirect(url_for('dashboard'))

    # 4. Show the form with existing data
    return render_template('edit_transaction.html', transaction=transaction)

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

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('login'))

# --- Main Execution Block ---
if __name__ == '__main__':
    with app.app_context():
        db.create_all() # This creates the tables if they don't exist
    app.run(debug=True)