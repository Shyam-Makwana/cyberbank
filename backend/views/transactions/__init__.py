from flask import Blueprint
from .transaction import transactions
transaction_bp = Blueprint('transactions', __name__)

transaction_bp.register_blueprint(transactions)
