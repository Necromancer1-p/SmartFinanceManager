from flask import Flask, render_template
from flask_sqlalchemy import SQLAlchemy

app = Flask(__name__)
# Secret key for sessions (keep it secret in real life)
app.config['SECRET_KEY'] = 'parth_secret_key'
# Database configuration
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///finance.db'

db = SQLAlchemy(app)

# --- Routes ---
@app.route('/')
def home():
    return "<h1>Smart Finance Manager is Live!</h1>"

if __name__ == '__main__':
    app.run(debug=True)