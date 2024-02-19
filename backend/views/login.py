from flask import Blueprint, request, jsonify
import requests
import os
import ast

login_bp = Blueprint('login', __name__)

@login_bp.route('/login', methods=['POST'])
def login():
    token = request.json.get("token")
    r = requests.get(f"https://www.google.com/recaptcha/api/siteverify?secret={os.getenv('SECRET_KEY')}&response={token}")
    response = r.json()
    print(response)
    if response["success"] == True:
        return jsonify({"success": "Login successfully.", "name": "Shyam", "role": "1055"}), 201
    else:
        return jsonify({"error": "Invalid or missing user_id"}), 400
