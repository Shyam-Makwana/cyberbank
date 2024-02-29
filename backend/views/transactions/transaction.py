from flask import Blueprint, jsonify
from flask import request
from db.models import Transaction, TransactionStatus

transactions = Blueprint("transactions", __name__)

@transactions.route("/get-all", methods=["GET"])
def get_all():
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


@transactions.route("/create-transaction", methods=["POST"])
def create_transaction():
    try:
        print(request.get_json(), type(request.get_json()))
        req_data = request.get_json()
        transaction = Transaction(**req_data)
        transaction.status = TransactionStatus.IN_PROGRESS
        if transaction.is_va
        return jsonify({"message": "success"})
    except Exception as e:
        print("error occurred while creating transaction", e)


