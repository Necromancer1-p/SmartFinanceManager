from flask import Flask, render_template, request, redirect, url_for, flash
from extensions import db
from models import User, Transaction
from werkzeug.security import generate_password_hash, check_password_hash
from flask_login import LoginManager, login_user, login_required, logout_user, current_user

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
    return render_template('layout.html')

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
    transactions = current_user.transactions
    
    # 1. Calculate Income and Expense totals
    total_income = sum(t.amount for t in transactions if t.type == 'Income')
    total_expense = sum(t.amount for t in transactions if t.type == 'Expense')
    
    # 2. Calculate final balance
    balance = total_income - total_expense
    
    # 3. Pass 'balance' to the HTML
    return render_template('dashboard.html', name=current_user.username, transactions=transactions, balance=balance)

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

# app.py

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