from flask import Blueprint, jsonify

from db.models import User
from db import get_session
user_info = Blueprint("user_info", __name__)


@user_info.route("/get-data", methods=["GET"])
def get_data():
    data = {
        "user_id": 1000,
        "email_id": "makwanashyam6@gmail.com",
        "first_name": "Shyam",
        "last_name": "Makwana",
        "role": "customer",
        "dob": "05/27/2000",
        "mobile_no": "6467265615",
        "address": "2675 E 7th St, Apt I",
        "city": "Bloomington",
        "state": "Indiana",
        "zip_code": "47408",
    }

    return jsonify({"data": data})

@user_info.route("/get-all", methods=["GET"])
def get_all():
    session = get_session()
    data = session.query(User).order_by(User.created_at.desc()).all()
    return jsonify(data)
