from flask import Flask, render_template
from flask_sqlalchemy import SQLAlchemy

app = Flask(__name__)
app.config['SECRET_KEY'] = 'parth_secret_key'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///finance.db'

db = SQLAlchemy(app)

# --- ADD THIS LINE HERE ---
# This tells the app about the tables we defined in models.py
from models import User, Transaction 
# --------------------------

@app.route('/')
def home():
    return "<h1>Smart Finance Manager is Live!</h1>"

if __name__ == '__main__':
    app.run(debug=True)