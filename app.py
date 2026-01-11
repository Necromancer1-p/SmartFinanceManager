from flask import Flask, render_template, request, redirect, url_for, flash
from extensions import db
from models import User, Transaction
# Import hashing library (Security First!)
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
app.config['SECRET_KEY'] = 'parth_secret_key'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///finance.db'

db.init_app(app)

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
    # We will update this logic next, but let's keep the page rendering for now
    return render_template('login.html')

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)