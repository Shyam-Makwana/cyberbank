from flask import Blueprint
from .auth import auth
auth_bp = Blueprint('auth', __name__)

auth_bp.register_blueprint(auth)
