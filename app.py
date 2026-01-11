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
login_manager.login_view = 'login' # Where to send users if they aren't logged in

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# --- Routes ---
@app.route('/')
def home():
    # We will use the layout soon
    return render_template('layout.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        # 1. Get data from form
        username = request.form.get('username')
        email = request.form.get('email')
        password = request.form.get('password')

        # 2. Check if user already exists
        user_exists = User.query.filter_by(email=email).first()
        if user_exists:
            flash('Email already registered! Try logging in.', 'danger')
            return redirect(url_for('register'))

        # 3. Hash the password (Make it unreadable)
        hashed_password = generate_password_hash(password, method='pbkdf2:sha256')

        # 4. Create new User
        new_user = User(username=username, email=email, password=hashed_password)

        # 5. Save to DB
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

        # 1. Find user by email
        user = User.query.filter_by(email=email).first()

        # 2. Check if user exists AND password matches
        if user and check_password_hash(user.password, password):
            login_user(user) # This creates the session!
            flash('Login Successful! Welcome back.', 'success')
            return redirect(url_for('dashboard')) # We will make this page next
        else:
            flash('Login failed. Check email and password.', 'danger')

    return render_template('login.html')

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)



@app.route('/dashboard')
@login_required  # Make sure to import login_required if you use this!
def dashboard():
    return render_template('dashboard.html', user=current_user)
    # Later we will replace this string with: render_template('dashboard.html')



@app.route('/logout')
def logout():
    logout_user()  # This clears the user session
    return redirect(url_for('login')) # Redirects them back to the login page


from flask_login import login_required, current_user

@app.route('/dashboard')
@login_required  # This protects the page so only logged-in users can see it
def dashboard():
    # We will pass the 'name' variable to the HTML
    return render_template('dashboard.html', name=current_user.username)