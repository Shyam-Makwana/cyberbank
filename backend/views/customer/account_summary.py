from flask import Blueprint, jsonify

account_summary = Blueprint("account_summary", __name__)

@account_summary.route("/get-data", methods=["GET"])
def get_data():
    data = {
        "checking": {
            "account_holder": "Shyam Makwana",
            "account_no": 2707199912,
            "routing_no": 87293733,
            "account_type": "Checking",
            "account_balance": 453,
        },
        "savings": {},
    }
    return jsonify({"data": data})


@account_summary.route("/add-account", methods=["GET"])
def add_account():
    data = {
        "checking": {
            "account_holder": "Shyam Makwana",
            "account_no": 2707199912,
            "routing_no": 87293733,
            "account_type": "Checking",
            "account_balance": 453,
        },
        "savings": {
            "account_holder": "Shyam Makwana",
            "account_no": 2707199924,
            "routing_no": 87293733,
            "account_type": "Savings",
            "account_balance": 4330,
        },
    }
    return jsonify({"data": data})
