from flask import Blueprint, request, jsonify, current_app, make_response
from extensions import db
from models import User, Transaction
from routes.auth import token_required, _cookie_options  # ✅ IMP: Added Import
from sqlalchemy import func, case
from werkzeug.security import generate_password_hash, check_password_hash
import secrets
import os
from PIL import Image

# Define the Blueprint
main_bp = Blueprint('main', __name__)

# ✅ HEALTH CHECK ROUTE
@main_bp.route('/')
def home():
    return "Backend is running successfully! 🚀", 200

ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}

# --- HELPER: Save Profile Picture ---
def save_picture(form_picture):
    random_hex = secrets.token_hex(8)
    _, f_ext = os.path.splitext(form_picture.filename)
    f_ext = f_ext.lower()
    if f_ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValueError("Unsupported image format. Please upload JPG, PNG, or WEBP.")

    picture_fn = random_hex + f_ext
    
    folder_path = os.path.join(current_app.root_path, 'static', 'profile_pics')
    
    if not os.path.exists(folder_path):
        os.makedirs(folder_path)

    picture_path = os.path.join(folder_path, picture_fn)
    output_size = (150, 150)
    i = Image.open(form_picture)
    i.thumbnail(output_size)
    i.save(picture_path)
    return picture_fn

def _delete_profile_picture(filename):
    """Remove a non-default profile picture from disk if it exists."""
    if not filename or filename == 'default.jpg':
        return
    file_path = os.path.join(current_app.root_path, 'static', 'profile_pics', filename)
    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except OSError as exc:
            current_app.logger.warning("Failed to remove old profile picture %s: %s", filename, exc)

# ✅ PROFILE ROUTE
@main_bp.route('/profile', methods=['GET', 'POST', 'DELETE'])
@token_required  # <-- Changed decorator
def profile(current_user):  # <-- Added current_user
    if request.method == 'GET':
        total_tx, total_income, total_expense = db.session.query(
            func.count(Transaction.id),
            func.coalesce(func.sum(case((Transaction.type == 'Income', Transaction.amount), else_=0)), 0),
            func.coalesce(func.sum(case((Transaction.type == 'Expense', Transaction.amount), else_=0)), 0),
        ).filter(Transaction.user_id == current_user.id).one()

        total_income = float(total_income)
        total_expense = float(total_expense)
        balance = total_income - total_expense

        image_file = current_user.image_file

        return jsonify({
            "username": current_user.username,
            "email": current_user.email,
            "image_file": image_file,
            "stats": {
                "total_tx": int(total_tx),
                "total_income": total_income,
                "total_expense": total_expense,
                "balance": balance
            }
        })

    if request.method == 'POST':
        new_username = (request.form.get('username') or '').strip()
        new_email = (request.form.get('email') or '').strip()

        if not new_username or not new_email:
            return jsonify({"message": "Username and email cannot be empty.", "status": "error"}), 400
        if len(new_username) > 20:
            return jsonify({"message": "Username must be 20 characters or fewer.", "status": "error"}), 400
        if len(new_email) > 120:
            return jsonify({"message": "Email must be 120 characters or fewer.", "status": "error"}), 400

        if 'profile_pic' in request.files:
            file = request.files['profile_pic']
            if file.filename != '':
                try:
                    old_image = current_user.image_file
                    picture_file = save_picture(file)
                    current_user.image_file = picture_file
                    _delete_profile_picture(old_image)
                except (ValueError, OSError) as e:
                    return jsonify({"message": str(e) if isinstance(e, ValueError) else "Invalid image file.", "status": "error"}), 400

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

    if request.method == 'DELETE':
        data = request.get_json(silent=True) or {}
        password = data.get('password') or ''
        if not password or not check_password_hash(current_user.password, password):
            return jsonify({"message": "Incorrect password.", "status": "error"}), 401

        image_to_delete = current_user.image_file
        try:
            Transaction.query.filter_by(user_id=current_user.id).delete()
            db.session.delete(current_user)
            db.session.commit()
        except Exception as exc:
            db.session.rollback()
            current_app.logger.error("Failed to delete account for user %s: %s", current_user.id, exc)
            return jsonify({"message": "Failed to delete account.", "status": "error"}), 500

        _delete_profile_picture(image_to_delete)
        cookie_opts = _cookie_options()
        resp = make_response(jsonify({"message": "Account deleted successfully.", "status": "success"}))
        resp.set_cookie('access_token', '', expires=0, **cookie_opts)
        resp.set_cookie('refresh_token', '', expires=0, path='/refresh', **cookie_opts)
        return resp, 200