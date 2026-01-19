from flask import Blueprint, request, jsonify, current_app
from flask_login import login_required, current_user
from extensions import db
from models import User, Transaction
from werkzeug.security import generate_password_hash
import secrets
import os
from PIL import Image

# Define the Blueprint
main_bp = Blueprint('main', __name__)

# ✅ HEALTH CHECK ROUTE (Ye UptimeRobot ke liye hai)
@main_bp.route('/')
def home():
    return "Backend is running successfully! 🚀", 200

# --- HELPER: Save Profile Picture ---
def save_picture(form_picture):
    random_hex = secrets.token_hex(8)
    _, f_ext = os.path.splitext(form_picture.filename)
    picture_fn = random_hex + f_ext
    
    # In Blueprints, we use 'current_app.root_path' instead of 'app.root_path'
    folder_path = os.path.join(current_app.root_path, 'static', 'profile_pics')
    
    if not os.path.exists(folder_path):
        os.makedirs(folder_path)

    picture_path = os.path.join(folder_path, picture_fn)
    output_size = (150, 150)
    i = Image.open(form_picture)
    i.thumbnail(output_size)
    i.save(picture_path)
    return picture_fn

@main_bp.route('/profile', methods=['GET', 'POST'])
@login_required
def profile():
    if request.method == 'GET':
        user_transactions = Transaction.query.filter_by(user_id=current_user.id).all()
        
        # Calculate stats (converting Decimal to float for JSON safety)
        total_income = sum(float(t.amount) for t in user_transactions if t.type == 'Income')
        total_expense = sum(float(t.amount) for t in user_transactions if t.type == 'Expense')
        balance = total_income - total_expense
        
        image_file = current_user.image_file
        
        return jsonify({
            "username": current_user.username,
            "email": current_user.email,
            "image_file": image_file,
            "stats": {
                "total_tx": len(user_transactions),
                "total_income": total_income,
                "total_expense": total_expense,
                "balance": balance
            }
        })

    if request.method == 'POST':
        new_username = request.form.get('username')
        new_email = request.form.get('email')
        
        if 'profile_pic' in request.files:
            file = request.files['profile_pic']
            if file.filename != '':
                picture_file = save_picture(file)
                current_user.image_file = picture_file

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