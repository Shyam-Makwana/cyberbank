from flask import Blueprint, jsonify

account_access = Blueprint("account_access", __name__)

@account_access.route("/get_data", methods=["GET"])
def get_data():
    data = [
        {
            "id": 20,
            "name": "Donald Trump",
            "customer_id": "CB233483746",
            "type": "Savings",
            "email": "donald@usa.com",
        },
        {
            "id": 35,
            "name": "Joe Biden",
            "customer_id": "CB287483754",
            "type": "Current",
            "email": "joe@usa.com",
        },
        {
            "id": 37,
            "name": "Dhairya Shah",
            "customer_id": "CB297483787",
            "type": "Savings",
            "email": "shyam@usa.com",
        },
    ]

    return jsonify({"data": data})
