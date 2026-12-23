from extensions import db
from datetime import datetime

class User(db.Model): 
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(20), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    image_file = db.Column(db.String(100), nullable=False, default='default.jpg')
    password = db.Column(db.String(60), nullable=False)
    is_verified = db.Column(db.Boolean, nullable=False, default=False)
    transactions = db.relationship('Transaction', backref='author', lazy=True)

    def __init__(
        self,
        username: str,
        email: str,
        password: str,
        is_verified: bool = False,
        image_file: str = 'default.jpg',
    ):
        self.username = username
        self.email = email
        self.password = password
        self.is_verified = is_verified
        self.image_file = image_file

class Transaction(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    # (10, 2) means total 10 digits, allowing 2 decimal places (like 99999999.99)
    amount = db.Column(db.Numeric(10, 2), nullable=False)
    category = db.Column(db.String(50), nullable=False) # e.g., Food, Travel
    type = db.Column(db.String(10), nullable=False)     # 'Income' or 'Expense'
    date_posted = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)