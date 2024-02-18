from flask import Blueprint, jsonify
from flask import current_app
import os
import time

account_access = Blueprint('account_access', __name__)

@account_access.route('/account_access/get_data', methods=['GET'])
def get_data():
    time.sleep(3)
    return jsonify({"data": "data"})
