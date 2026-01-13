from flask import Flask, render_template, request, redirect, url_for, flash
from extensions import db
from models import User, Transaction
from werkzeug.security import generate_password_hash, check_password_hash
from flask_login import LoginManager, login_user, login_required, logout_user, current_user
from datetime import datetime
import csv
import io
from flask import make_response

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
    if request.method == 'POST':
        username = request.form.get('username')
        email = request.form.get('email')
        password = request.form.get('password')

        user_exists = User.query.filter_by(email=email).first()
        if user_exists:
            flash('Email already registered! Try logging in.', 'danger')
            return redirect(url_for('register'))

        hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
        new_user = User(username=username, email=email, password=hashed_password)

        try:
            db.session.add(new_user)
            db.session.commit()
            flash('Account created successfully! Please Login.', 'success')
            return redirect(url_for('login'))
        except:
            flash('Error creating account. Username might be taken.', 'danger')

    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form.get('email')
        password = request.form.get('password')

        user = User.query.filter_by(email=email).first()

        if user and check_password_hash(user.password, password):
            login_user(user)
            flash('Login Successful! Welcome back.', 'success')
            return redirect(url_for('dashboard')) 
        else:
            flash('Login failed. Check email and password.', 'danger')

    return render_template('login.html')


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
    for t in all_transactions: 
        if t.type == 'Expense':
            if t.category in expense_data:
                expense_data[t.category] += t.amount
            else:
                expense_data[t.category] = t.amount
    
    labels = list(expense_data.keys())
    values = list(expense_data.values())
    
    # 5. Send data to HTML
    return render_template('dashboard.html', 
                           name=current_user.username, 
                           transactions=pagination, # Send the 10 rows for the table
                           balance=balance,         # Send the correct balance
                           labels=labels,           # Send the correct chart data
                           values=values,
                           total_income=total_income,  
                           total_expense=total_expense)

@app.route('/profile', methods=['GET', 'POST'])
@login_required
def profile():
    if request.method == 'POST':
        # 1. Get new data from form
        new_username = request.form.get('username')
        new_email = request.form.get('email')

        # 2. Update the current user object
        current_user.username = new_username
        current_user.email = new_email

        # 3. Try to save (Handle error if username/email is taken)
        try:
            db.session.commit()
            flash('Profile updated successfully!', 'success')
            return redirect(url_for('profile'))
        except:
            db.session.rollback() # Cancel the changes if error
            flash('Error! That username or email is already taken.', 'danger')

    return render_template('profile.html', user=current_user)

@app.route('/add', methods=['GET', 'POST'])
@login_required
def add_transaction():
    if request.method == 'POST':
        amount = request.form.get('amount')
        category = request.form.get('category')
        type = request.form.get('type')

        # Create the transaction object
        new_transaction = Transaction(
            amount=amount, 
            category=category, 
            type=type, 
            author=current_user # This links it to the logged-in user
        )

        # Save to DB
        db.session.add(new_transaction)
        db.session.commit()
        
        flash('Transaction Added Successfully!', 'success')
        return redirect(url_for('dashboard'))

    return render_template('add_transaction.html')


@app.route('/delete/<int:id>')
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