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


@account_summary.route("/add-account", methods=["POST"])
def add_account():
    req_data = request.get_json()
    account_type = req_data["account_type"]
    print(account_type)
    return {"message": "success"}

# Figure out soft delete
@account_summary.route("/delete-account", methods=["POST"])
def delete_account():
    req_data = request.get_json()
    account_no = req_data["account_no"]
    print(account_no)
    # session = get_session()
    # data = request.get_json()
    # account_no = data.get('account_no')
    # current_account = session.query(Account).get(UUID(account_no))
    # print(current_account)
    # session.delete(current_account)
    # session.commit()
    return {"message": "success"}