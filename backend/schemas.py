from extensions import ma
from models import Transaction
from marshmallow import fields, validate

class TransactionSchema(ma.SQLAlchemyAutoSchema):
    class Meta:
        model = Transaction
        load_instance = True # This automatically converts valid data into a Transaction object!
        include_fk = True

    # Here we define our strict rules:
    amount = fields.Float(
        required=True, 
        validate=validate.Range(min=0.01, max=99999999.99, error="Amount must be between 0.01 and 99,999,999.99.")
    )
    category = fields.String(
        required=True, 
        validate=validate.Length(min=2, max=50, error="Category name must be between 2 and 50 characters.")
    )
    type = fields.String(
        required=True, 
        validate=validate.OneOf(["Income", "Expense"], error="Type must be exactly 'Income' or 'Expense'.")
    )
    date_posted = fields.DateTime(
        required=True, 
        data_key="date", 
        format="%Y-%m-%d", 
        error_messages={"invalid": "Kindly provide a valid date format (YYYY-MM-DD)."}
    )