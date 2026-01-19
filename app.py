from flask import Flask, jsonify
from flask_cors import CORS
from extensions import db
from models import User
from flask_login import LoginManager
from dotenv import load_dotenv
import os
import secrets
from routes.auth import auth_bp
from routes.transactions import transactions_bp
from routes.main import main_bp

load_dotenv() # Load env variables

app = Flask(__name__)

# --- 1. CONFIGURATION ---
# Secret Key
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY') or secrets.token_hex(16)

# ✅ DATABASE CONFIG
database_url = os.environ.get('DATABASE_URL')
if database_url and database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql://", 1)

app.config['SQLALCHEMY_DATABASE_URI'] = database_url or 'sqlite:///finance.db'

# 🛑 NEW COOKIE FIX (Iske bina Login nahi hoga)
app.config['SESSION_COOKIE_SAMESITE'] = 'None'
app.config['SESSION_COOKIE_SECURE'] = True

# --- 2. ENABLE CORS ---
# ✅ Remove trailing slash from Netlify URL if present
CORS(app, origins=[
    "http://localhost:5173", 
    "https://smart-financemanager.netlify.app"
], supports_credentials=True)

db.init_app(app)

# --- 3. LOGIN SETUP ---
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'auth.login'

@login_manager.unauthorized_handler
def unauthorized():
    return jsonify({"message": "Unauthorized", "status": "error"}), 401

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# --- 4. REGISTER BLUEPRINTS ---
app.register_blueprint(auth_bp)
app.register_blueprint(transactions_bp)
app.register_blueprint(main_bp)

# ✅ CRITICAL FIX: Create tables automatically on Render launch
with app.app_context():
    db.create_all()

# ✅ HEALTH CHECK ROUTE (For UptimeRobot)
@app.route('/')
def home():
    return "Backend is running successfully! 🚀", 200    

if __name__ == '__main__':
    app.run(debug=True)