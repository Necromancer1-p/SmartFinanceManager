from flask import Blueprint, request, jsonify, current_app, make_response
from extensions import db
from models import User
from werkzeug.security import generate_password_hash, check_password_hash
# Login required hata diya, ab hum apna custom decorator use karenge
import jwt
import datetime
from functools import wraps

auth_bp = Blueprint('auth', __name__)

# ✅ 1. SECURITY GUARD (Token Checker Decorator)
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        # Header check hata diya, ab direct cookie se token nikalenge
        token = request.cookies.get('access_token')
        
        if not token:
            return jsonify({'message': 'Token is missing!'}), 401
        
        try:
            # Token decode karo
            data = jwt.decode(token, current_app.config['SECRET_KEY'], algorithms=["HS256"])
            current_user = User.query.filter_by(email=data['email']).first()
        except:
            return jsonify({'message': 'Token is invalid!'}), 401
            
        return f(current_user, *args, **kwargs)
    
    return decorated

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    # ... (Register code same rahega) ...
    if User.query.filter_by(email=data.get('email')).first():
        return jsonify({"message": "Email already registered!", "status": "error"}), 400
    
    hashed_password = generate_password_hash(data.get('password'), method='pbkdf2:sha256')
    new_user = User(username=data.get('username'), email=data.get('email'), password=hashed_password)
    
    try:
        db.session.add(new_user)
        db.session.commit()
        return jsonify({"message": "Account created! Please login.", "status": "success"}), 201
    except Exception as e:
        return jsonify({"message": str(e), "status": "error"}), 500

# ✅ 2. LOGIN ROUTE (Token Generator)
@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data.get('email')).first()

    if user and check_password_hash(user.password, data.get('password')):
        # Token Banao (Expiring in 7 days)
        token = jwt.encode({
            'email': user.email,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(days=7)
        }, current_app.config['SECRET_KEY'], algorithm="HS256")

        resp = make_response(jsonify({
            "message": "Login Successful!",
            "status": "success",
            "user": {"username": user.username, "email": user.email}
        }))
        
        resp.set_cookie(
            'access_token',
            token,
            httponly=True,
            secure=True,     # Keep True if using HTTPS, otherwise False for localhost HTTP testing
            samesite='None'  # You already have Samesite='None' in app.py, keeping it consistent
        )
        return resp, 200
    

@auth_bp.route('/logout', methods=['POST'])
def logout():
    resp = make_response(jsonify({"message": "Logged out", "status": "success"}))
    resp.set_cookie('access_token', '', expires=0) # Cookie delete ho jayegi
    return resp