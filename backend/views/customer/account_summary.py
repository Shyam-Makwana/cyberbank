from flask import Blueprint, jsonify
from flask import current_app
import os
import time

account_summary = Blueprint('account_summary', __name__)

@account_summary.route('/account_summary/get_data', methods=['GET'])
def get_data():
    time.sleep(3)
    return jsonify({"data": "data"})
