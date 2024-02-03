from flask import Blueprint, jsonify
from flask import current_app
import os

home_bp = Blueprint('home', __name__)

@home_bp.route('/get_home', methods=['GET'])
def get_home():

    secret_key = os.getenv('SECRET_KEY')
    database_url = os.getenv('DATABASE_URL')
    print(secret_key, database_url)

    SOME_OTHER_CONFIG = current_app.config['SOME_OTHER_CONFIG']
    print(SOME_OTHER_CONFIG)

    return jsonify({"message": "Hello from the home page!"})
