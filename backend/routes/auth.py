from flask import Blueprint, request, jsonify, current_app, make_response
from extensions import db
from models import User
from utils.email import send_verification_email, send_password_reset_email
from werkzeug.security import generate_password_hash, check_password_hash
import os
import jwt
import datetime
from functools import wraps

auth_bp = Blueprint('auth', __name__)

def _get_user_from_token_data(data):
    """Look up User from decoded JWT payload, preferring user_id with email fallback."""
    if data.get('purpose') in ('email_verify', 'password_reset'):
        return None
    if 'user_id' in data:
        return db.session.get(User, data['user_id'])
    if 'email' in data:
        return User.query.filter_by(email=data['email']).first()
    return None

def _send_user_verification_email(user):
    """Generate a 30-minute verification token and email the verification link."""
    token = jwt.encode({
        'user_id': user.id,
        'purpose': 'email_verify',
        'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=30)
    }, current_app.config['SECRET_KEY'], algorithm="HS256")
    frontend_url = os.environ.get('FRONTEND_URL', 'http://localhost:5173').rstrip('/')
    verify_url = f"{frontend_url}/verify-email?token={token}"
    return send_verification_email(user.email, user.username, verify_url)

def _cookie_options():
    """Return environment-aware cookie security attributes."""
    return {
        'httponly': True,
        'secure': current_app.config.get('SESSION_COOKIE_SECURE', False),
        'samesite': current_app.config.get('SESSION_COOKIE_SAMESITE', 'Lax'),
    }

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
            current_user = _get_user_from_token_data(data)
            if not current_user:
                return jsonify({'message': 'User not found!'}), 401
        except:
            return jsonify({'message': 'Token is invalid!'}), 401
            
        return f(current_user, *args, **kwargs)
    
    return decorated

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    username = (data.get('username') or '').strip()
    email = (data.get('email') or '').strip()
    password = data.get('password') or ''

    if not username or not email or not password:
        return jsonify({"message": "Username, email, and password are required.", "status": "error"}), 400
    if len(username) > 20:
        return jsonify({"message": "Username must be 20 characters or fewer.", "status": "error"}), 400
    if len(email) > 120:
        return jsonify({"message": "Email must be 120 characters or fewer.", "status": "error"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"message": "Email already registered!", "status": "error"}), 400
    if User.query.filter_by(username=username).first():
        return jsonify({"message": "Username already taken!", "status": "error"}), 400

    hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
    new_user = User(username=username, email=email, password=hashed_password, is_verified=False)

    try:
        db.session.add(new_user)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e), "status": "error"}), 500

    email_sent = _send_user_verification_email(new_user)
    if email_sent:
        return jsonify({
            "message": "Account created! Please check your email to verify your account.",
            "status": "success"
        }), 201
    return jsonify({
        "message": "Account created, but we could not send the verification email. Please try resending it.",
        "status": "success"
    }), 201

@auth_bp.route('/verify-email', methods=['GET', 'POST'])
def verify_email():
    token = request.args.get('token') or (request.get_json(silent=True) or {}).get('token')
    if not token:
        return jsonify({"message": "Verification token is missing.", "status": "error"}), 400

    try:
        data = jwt.decode(token, current_app.config['SECRET_KEY'], algorithms=["HS256"])
        if data.get('purpose') != 'email_verify':
            return jsonify({"message": "Invalid verification token.", "status": "error"}), 400
        user = db.session.get(User, data.get('user_id'))
        if not user:
            return jsonify({"message": "User not found.", "status": "error"}), 404
        if not user.is_verified:
            user.is_verified = True
            db.session.commit()
        return jsonify({"message": "Email verified successfully! You can now log in.", "status": "success"}), 200
    except jwt.ExpiredSignatureError:
        return jsonify({"message": "Verification link has expired. Please request a new one.", "status": "error"}), 400
    except Exception:
        return jsonify({"message": "Invalid verification token.", "status": "error"}), 400

@auth_bp.route('/resend-verification', methods=['POST'])
def resend_verification():
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip()
    if not email:
        return jsonify({"message": "Email is required.", "status": "error"}), 400

    user = User.query.filter_by(email=email).first()
    if user and not user.is_verified:
        _send_user_verification_email(user)

    return jsonify({
        "message": "If an unverified account exists for that email, a verification link has been sent.",
        "status": "success"
    }), 200

@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip()
    if not email:
        return jsonify({"message": "Email is required.", "status": "error"}), 400

    user = User.query.filter_by(email=email).first()
    if user:
        token = jwt.encode({
            'user_id': user.id,
            'purpose': 'password_reset',
            'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=15)
        }, current_app.config['SECRET_KEY'], algorithm="HS256")
        frontend_url = os.environ.get('FRONTEND_URL', 'http://localhost:5173').rstrip('/')
        reset_url = f"{frontend_url}/reset-password?token={token}"
        send_password_reset_email(user.email, user.username, reset_url)

    return jsonify({
        "message": "If an account exists for that email, a password reset link has been sent.",
        "status": "success"
    }), 200

@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    data = request.get_json(silent=True) or {}
    token = data.get('token') or ''
    new_password = data.get('password') or ''

    if not token or not new_password:
        return jsonify({"message": "Token and new password are required.", "status": "error"}), 400

    try:
        payload = jwt.decode(token, current_app.config['SECRET_KEY'], algorithms=["HS256"])
        if payload.get('purpose') != 'password_reset':
            return jsonify({"message": "Invalid reset token.", "status": "error"}), 400
        user = db.session.get(User, payload.get('user_id'))
        if not user:
            return jsonify({"message": "User not found.", "status": "error"}), 404
        user.password = generate_password_hash(new_password, method='pbkdf2:sha256')
        db.session.commit()
        return jsonify({"message": "Password reset successfully! You can now log in.", "status": "success"}), 200
    except jwt.ExpiredSignatureError:
        return jsonify({"message": "Reset link has expired. Please request a new one.", "status": "error"}), 400
    except Exception:
        return jsonify({"message": "Invalid reset token.", "status": "error"}), 400

# ✅ 2. LOGIN ROUTE (Token Generator)
@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    user = User.query.filter_by(email=data.get('email')).first()

    if user and check_password_hash(user.password, data.get('password') or ''):
        if not user.is_verified:
            return jsonify({
                "message": "Please verify your email before logging in.",
                "status": "error",
                "needs_verification": True
            }), 403
        # 1. Access Token (Expiring in 15 Minutes)
        access_token = jwt.encode({
            'user_id': user.id,
            'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=15)
        }, current_app.config['SECRET_KEY'], algorithm="HS256")

        # 2. Refresh Token (Expiring in 7 Days)
        refresh_token = jwt.encode({
            'user_id': user.id,
            'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=7)
        }, current_app.config['SECRET_KEY'], algorithm="HS256")

        resp = make_response(jsonify({
            "message": "Login Successful!",
            "status": "success",
            "user": {"username": user.username, "email": user.email}
        }))
        
        cookie_opts = _cookie_options()

        # Set both cookies
        resp.set_cookie('access_token', access_token, **cookie_opts)
        
        # Only send refresh token to the /refresh endpoint for extra security
        resp.set_cookie('refresh_token', refresh_token, path='/refresh', **cookie_opts)
        
        return resp, 200
    else:
        return jsonify({"message": "Login Failed.", "status": "error"}), 401

# It checks the refresh token and if valid, it issues a new access token   
@auth_bp.route('/refresh', methods=['POST'])
def refresh():
    # Get the refresh token from cookies
    refresh_token = request.cookies.get('refresh_token')
    
    if not refresh_token:
        return jsonify({'message': 'Refresh token is missing!'}), 401
        
    try:
        # Decode refresh token
        data = jwt.decode(refresh_token, current_app.config['SECRET_KEY'], algorithms=["HS256"])
        user = _get_user_from_token_data(data)
        if not user:
            return jsonify({'message': 'User not found!'}), 401

        # Issue a brand new Access Token for another 15 mins
        new_access_token = jwt.encode({
            'user_id': user.id,
            'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=15)
        }, current_app.config['SECRET_KEY'], algorithm="HS256")
        
        resp = make_response(jsonify({"message": "Token refreshed successfully", "status": "success"}))
        resp.set_cookie('access_token', new_access_token, **_cookie_options())
        return resp, 200
        
    except jwt.ExpiredSignatureError:
        return jsonify({'message': 'Refresh token expired, kindly login again'}), 401
    except Exception:
        return jsonify({'message': 'Invalid refresh token'}), 401    
    

@auth_bp.route('/logout', methods=['POST'])
def logout():
    cookie_opts = _cookie_options()
    resp = make_response(jsonify({"message": "Logged out", "status": "success"}))
    resp.set_cookie('access_token', '', expires=0, **cookie_opts)
    resp.set_cookie('refresh_token', '', expires=0, path='/refresh', **cookie_opts)
    return resp