from flask import Blueprint, request, jsonify
import requests
import MySQLdb
import os

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/signup", methods=["POST"])
def signup():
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
    # Connect to the database
    connection = MySQLdb.connect(
        host=os.getenv("DB_HOST"),
        user=os.getenv("DB_USERNAME"),
        passwd=os.getenv("DB_PASSWORD"),
        db=os.getenv("DB_NAME"),
        autocommit=True,
        ssl_mode="VERIFY_IDENTITY",
        ssl={"ca": os.getenv("CA_CERT_PATH")},
    )
    try:
        cursor = connection.cursor()

        query = "SELECT * FROM demo where id = 2;"
        cursor.execute(query)

        result = cursor.fetchall()
        print(result)

    except MySQLdb.Error as e:
        print("MySQL Error:", e)

    finally:
        cursor.close()
        connection.close()

    captchaToken = request.json.get("captchaToken")
    r = requests.get(
        f"https://www.google.com/recaptcha/api/siteverify?secret={os.getenv('SECRET_KEY')}&response={captchaToken}"
    )
    response = r.json()

    if response["success"] == True:
        return (
            jsonify(
                {"success": "Login successfully.", "name": result[0][1], "role": "1055"}
            ),
            201,
        )
    else:
        return jsonify({"error": "Login failed"}), 400
