from flask import Blueprint, request, jsonify, make_response, render_template
from extensions import db
from models import Transaction
from routes.auth import token_required  # ✅ IMP: Naya Decorator Import kiya
from datetime import datetime
from sqlalchemy import func
import csv
import io
from io import BytesIO
from xhtml2pdf import pisa

# Define the Blueprint
transactions_bp = Blueprint('transactions', __name__)

# ✅ 1. DASHBOARD
@transactions_bp.route('/dashboard', methods=['GET'])
@token_required  # <-- Change 1
def dashboard(current_user):  # <-- Change 2: current_user argument mein aaya
    page = request.args.get('page', 1, type=int)
    per_page = 10 
    
    # Ab 'current_user' seedha argument se aa raha hai
    base_query = Transaction.query.filter_by(user_id=current_user.id)
    
    search_query = request.args.get('q')
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')

    if search_query:
        base_query = base_query.filter(Transaction.category.ilike(f'%{search_query}%'))
    
    if start_date:
        base_query = base_query.filter(Transaction.date_posted >= datetime.strptime(start_date, '%Y-%m-%d'))
        
    if end_date:
        base_query = base_query.filter(Transaction.date_posted <= datetime.strptime(end_date, '%Y-%m-%d'))

    total_income = base_query.filter_by(type='Income').with_entities(func.sum(Transaction.amount)).scalar() or 0
    total_expense = base_query.filter_by(type='Expense').with_entities(func.sum(Transaction.amount)).scalar() or 0
    balance = total_income - total_expense

    expense_groups = base_query.filter_by(type='Expense').with_entities(Transaction.category, func.sum(Transaction.amount)).group_by(Transaction.category).all()
    labels = [row[0] for row in expense_groups]
    values = [float(row[1]) for row in expense_groups]

    trend_groups = base_query.filter_by(type='Expense').with_entities(func.date(Transaction.date_posted), func.sum(Transaction.amount)).group_by(func.date(Transaction.date_posted)).order_by(func.date(Transaction.date_posted)).all()
    trend_labels = [row[0] for row in trend_groups]
    trend_values = [float(row[1]) for row in trend_groups]

    pagination = base_query.order_by(Transaction.date_posted.desc()).paginate(page=page, per_page=per_page)

    return jsonify({
        "username": current_user.username,
        "balance": float(balance),
        "total_income": float(total_income),
        "total_expense": float(total_expense),
        "transactions": [{
            "id": t.id,
            "amount": float(t.amount),
            "category": t.category,
            "type": t.type,
            "date": t.date_posted.strftime('%Y-%m-%d')
        } for t in pagination.items],
        "pagination": {
            "current_page": pagination.page,
            "total_pages": pagination.pages
        },
        "expense_chart": { "labels": labels, "values": values },
        "trend_chart": { "labels": trend_labels, "values": trend_values }
    })

# ✅ 2. ADD TRANSACTION
@transactions_bp.route('/add', methods=['POST'])
@token_required
def add_transaction(current_user):  # <-- current_user added
    try:
        data = request.get_json()
        amount = data.get('amount')
        category = data.get('category').strip().title()
        type = data.get('type')
        date_str = data.get('date')

        if not amount:
            return jsonify({"message": "Amount is required", "status": "error"}), 400
        
        if float(amount) <= 0:
             return jsonify({"message": "Amount must be positive", "status": "error"}), 400

        if date_str:
            date_posted = datetime.strptime(date_str, '%Y-%m-%d')
        else:
            date_posted = datetime.utcnow()

        new_transaction = Transaction(
            amount=amount, 
            category=category, 
            type=type, 
            date_posted=date_posted, 
            author=current_user
        )

        db.session.add(new_transaction)
        db.session.commit()
        return jsonify({"message": "Transaction Added!", "status": "success"}), 201
    except Exception as e:
        return jsonify({"message": f"Error: {str(e)}", "status": "error"}), 500

# ✅ 3. DELETE TRANSACTION
@transactions_bp.route('/delete/<int:id>', methods=['POST'])
@token_required
def delete_transaction(current_user, id):  # <-- current_user PEHLE aayega, id baad mein
    transaction = Transaction.query.get_or_404(id)
    if transaction.author != current_user:
        return jsonify({"message": "Unauthorized", "status": "error"}), 403

    db.session.delete(transaction)
    db.session.commit()
    return jsonify({"message": "Deleted!", "status": "success"}), 200

# ✅ 4. EDIT TRANSACTION
@transactions_bp.route('/edit/<int:id>', methods=['GET', 'POST'])
@token_required
def edit_transaction(current_user, id):  # <-- current_user, id
    transaction = Transaction.query.get_or_404(id)
    if transaction.author != current_user:
        return jsonify({"message": "Unauthorized", "status": "error"}), 403

    if request.method == 'GET':
        return jsonify({
            "id": transaction.id,
            "amount": float(transaction.amount),
            "category": transaction.category,
            "type": transaction.type,
            "date": transaction.date_posted.strftime('%Y-%m-%d')
        })

    if request.method == 'POST':
        data = request.get_json()
        transaction.amount = data.get('amount')
        transaction.category = data.get('category').strip().title()
        transaction.type = data.get('type')
        if data.get('date'):
             transaction.date_posted = datetime.strptime(data.get('date'), '%Y-%m-%d')

        db.session.commit()
        return jsonify({"message": "Transaction Updated!", "status": "success"}), 200

# ✅ 5. EXPORT PDF
@transactions_bp.route('/export_pdf')
@token_required
def export_pdf(current_user):  # <-- current_user added
    transactions = Transaction.query.filter_by(user_id=current_user.id)\
        .order_by(Transaction.date_posted.desc()).all()
    
    class PDFTransaction:
        def __init__(self, t):
            self.date_posted = t.date_posted
            self.type = t.type
            self.amount = float(t.amount)
            try:
                self.category = t.category.encode('ascii', 'ignore').decode('ascii')
            except:
                self.category = t.category

    clean_transactions = [PDFTransaction(t) for t in transactions]
    
    income = sum(t.amount for t in transactions if t.type == 'Income')
    expense = sum(t.amount for t in transactions if t.type == 'Expense')
    balance = income - expense

    html = render_template('pdf_report.html', 
                           transactions=clean_transactions, 
                           balance=float(balance),
                           name=current_user.username,
                           date=datetime.now().strftime('%Y-%m-%d'))
    
    pdf_file = BytesIO()
    pisa_status = pisa.CreatePDF(BytesIO(html.encode('utf-8')), dest=pdf_file)

    if pisa_status.err:
        return "Error creating PDF", 500

    response = make_response(pdf_file.getvalue())
    response.headers['Content-Type'] = 'application/pdf'
    response.headers['Content-Disposition'] = 'attachment; filename=finance_report.pdf'
    return response

# ✅ 6. EXPORT EXCEL
@transactions_bp.route('/export_excel')
@token_required
def export_excel(current_user):  # <-- current_user added
    transactions = Transaction.query.filter_by(user_id=current_user.id)\
        .order_by(Transaction.date_posted.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(['Date', 'Category', 'Type', 'Amount'])

    for t in transactions:
        writer.writerow([
            t.date_posted.strftime('%Y-%m-%d'), 
            t.category, 
            t.type, 
            float(t.amount)
        ])

    output.seek(0)
    response = make_response(output.getvalue())
    response.headers["Content-Disposition"] = "attachment; filename=finance_data.csv"
    response.headers["Content-type"] = "text/csv"
    
    return response