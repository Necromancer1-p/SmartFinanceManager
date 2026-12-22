from flask_migrate import Migrate
from flask import Flask, jsonify
from flask_cors import CORS
from extensions import db, ma
from dotenv import load_dotenv
from marshmallow import ValidationError
from sqlalchemy.exc import SQLAlchemyError
from werkzeug.exceptions import HTTPException
import os
import secrets
from routes.auth import auth_bp
from routes.transactions import transactions_bp
from routes.main import main_bp

load_dotenv() # Load env variables

app = Flask(__name__)

# --- 1. CONFIGURATION ---
is_production = bool(os.environ.get('RENDER') or os.environ.get('DATABASE_URL'))

# Secret Key
secret_key = os.environ.get('SECRET_KEY')
if not secret_key:
    if is_production:
        raise RuntimeError("SECRET_KEY environment variable is required in production.")
    app.logger.warning("SECRET_KEY not set; using temporary development key.")
    secret_key = secrets.token_hex(16)
app.config['SECRET_KEY'] = secret_key

# ✅ DATABASE CONFIG
database_url = os.environ.get('DATABASE_URL')
if database_url:
    if database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql+psycopg://", 1)
    elif database_url.startswith("postgresql://"):
        database_url = database_url.replace("postgresql://", "postgresql+psycopg://", 1)

app.config['SQLALCHEMY_DATABASE_URI'] = database_url or 'sqlite:///finance.db'

# Cookie settings: Secure + SameSite=None in production HTTPS, Lax in local HTTP dev
app.config['SESSION_COOKIE_SAMESITE'] = 'None' if is_production else 'Lax'
app.config['SESSION_COOKIE_SECURE'] = is_production

# --- 2. ENABLE CORS ---
# ✅ Remove trailing slash from Netlify URL if present
CORS(app, origins=[
    "http://localhost:5173", 
    "https://smart-financemanager.netlify.app"
], supports_credentials=True)

# --- 3. INITIALIZE EXTENSIONS (Strict Order) ---
db.init_app(app)             # 1st: Database
ma.init_app(app)             # 2nd: Marshmallow (after db)
migrate = Migrate(app, db)   # 3rd: Migrate

# --- 4. REGISTER BLUEPRINTS ---
app.register_blueprint(auth_bp)
app.register_blueprint(transactions_bp)
app.register_blueprint(main_bp)

# --- 5. GLOBAL ERROR HANDLERS ---
@app.errorhandler(ValidationError)
def handle_validation_error(err):
    return jsonify({"message": "Validation failed", "errors": err.messages, "status": "error"}), 400

@app.errorhandler(HTTPException)
def handle_http_exception(err):
    return jsonify({"message": err.description, "status": "error"}), err.code

@app.errorhandler(SQLAlchemyError)
def handle_db_error(err):
    db.session.rollback()
    return jsonify({"message": "A database error occurred.", "status": "error"}), 500



if __name__ == '__main__':
    app.run(debug=True)