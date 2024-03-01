from flask import Blueprint, jsonify, request, g
from db.models import Account, User
from db import get_session
from uuid import UUID, uuid4

account_summary = Blueprint("account_summary", __name__)

@account_summary.route("/get-data", methods=["GET"])
def get_data():
    session = get_session()
    current_user = session.query(User).get(UUID(g.user_id))
    accounts = session.query(Account).filter_by(user_id=current_user.id).all()
    accounts_list = [account for account in accounts]
    # for acc in accounts_list:
    #     acc["holder_name"]=current_user.first_name + " " + current_user.last_name
    #accounts_list.append({"holder_name": current_user.first_name + " " + current_user.last_name})
    return {"data": [accounts_list, {"holder_name": current_user.first_name + " " + current_user.last_name}]}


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

# Figure out soft delete
@account_summary.route("/delete-account", methods=["POST"])
def delete_account():
    # session = get_session()
    # data = request.get_json()
    # account_no = data.get('account_no')
    # current_account = session.query(Account).get(UUID(account_no))
    # print(current_account)
    # session.delete(current_account)
    # session.commit()
    return {"message": "success"}