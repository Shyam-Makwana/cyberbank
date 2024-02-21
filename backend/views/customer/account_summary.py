from flask import Blueprint, jsonify

account_summary = Blueprint("account_summary", __name__)

@account_summary.route("/get_data", methods=["GET"])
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
