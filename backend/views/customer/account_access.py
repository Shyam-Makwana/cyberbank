from flask import Blueprint, jsonify

account_access = Blueprint("account_access", __name__)

@account_access.route("/get-data", methods=["GET"])
def get_data():
    data = [
        {
            "id": 20,
            "name": "Donald Trump",
            "user_id": "CB233483746",
            "type": "Savings",
            "email_id": "donald@usa.com",
        },
        {
            "id": 35,
            "name": "Joe Biden",
            "user_id": "CB287483754",
            "type": "Current",
            "email_id": "joe@usa.com",
        },
        {
            "id": 37,
            "name": "Dhairya Shah",
            "user_id": "CB297483787",
            "type": "Savings",
            "email_id": "shyam@usa.com",
        },
    ]

    return jsonify({"data": data})
