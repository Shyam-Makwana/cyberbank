from flask import Blueprint
from .account_access import account_access
from .account_summary import account_summary

customer_bp = Blueprint('customer', __name__)

customer_bp.register_blueprint(account_access, url_prefix='/account_access')
customer_bp.register_blueprint(account_summary, url_prefix='/account_summary')
