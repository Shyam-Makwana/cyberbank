from flask import Blueprint, request, jsonify
import requests
import os

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/signup", methods=["POST"])
def signup():
    print(request.json)
    return jsonify({"success": "Signup successfully."}), 201
    # print(request.headers)

    captchaToken = request.json.get("captchaToken")
    r = requests.get(
        f"https://www.google.com/recaptcha/api/siteverify?secret={os.getenv('SECRET_KEY')}&response={captchaToken}"
    )
    response = r.json()
    print(response)

    if response["success"] == True:
        return jsonify({"success": "Signup successfully."}), 201
    else:
        return jsonify({"error": "Signup failed"}), 400


@auth_bp.route("/login", methods=["POST"])
def login():

    captchaToken = request.json.get("captchaToken")
    r = requests.get(
        f"https://www.google.com/recaptcha/api/siteverify?secret={os.getenv('SECRET_KEY')}&response={captchaToken}"
    )
    response = r.json()

    if response["success"] == True:
        return jsonify({"success": "Login successfully.", "name": "Shyam", "role": "1055"}), 201
    else:
        return jsonify({"error": "Login failed"}), 400
