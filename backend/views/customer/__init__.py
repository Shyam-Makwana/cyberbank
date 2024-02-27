from flask import Blueprint
from .account_access import account_access
from .account_summary import account_summary
from .user_info import user_info

customer_bp = Blueprint('customer', __name__)

customer_bp.register_blueprint(user_info, url_prefix='/user-info')
customer_bp.register_blueprint(account_access, url_prefix='/account-access')
customer_bp.register_blueprint(account_summary, url_prefix='/account-summary')
