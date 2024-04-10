from flask import Blueprint, jsonify, request, g
from db.models import Account, User, Transaction, OTP
from db import get_session
from uuid import UUID, uuid4
import datetime

account_summary = Blueprint("account_summary", __name__)

@account_summary.route("/get-data", methods=["GET"])
def get_data():
    session = get_session()
    try:
        current_user = session.query(User).get(UUID(g.user_id))
        accounts = session.query(Account).filter(
        Account.user_id == current_user.id,
        Account.deleted_at.is_(None)).all()
        accounts_list = [account for account in accounts]
        
    
    # for acc in accounts_list:
    #     acc["holder_name"]=current_user.first_name + " " + current_user.last_name
    #accounts_list.append({"holder_name": current_user.first_name + " " + current_user.last_name})
    except Exception as e:
        session.rollback()
        raise e
    finally:
        session.close()
    return {"data": [accounts_list, {"holder_name": current_user.first_name + " " + current_user.last_name}]}

# Will Still add account for deleted user - Will be fixed
@account_summary.route("/add-account", methods=["POST"])
def add_account():
    req_data = request.get_json()
    account_type = req_data["account_type"]
    session = get_session()
    try:
        current_user = session.query(User).get(UUID(g.user_id))
        new_account = Account(user_id=current_user.id, type=account_type.upper(), balance=0.0)
        session.add(new_account)
        session.commit()
    except Exception as e:
        session.rollback()
        raise e
    finally:
        session.close()
    return {"message": "Account Created Successfully"}

@account_summary.route("/delete-user", methods=["POST"])
def delete_user(user_id=None):
    if user_id is None:
        req_data = request.get_json()
        user_id = UUID(req_data["user_id"])
    else:
        user_id = user_id
    session = get_session()
    current_user = session.query(User).get(user_id)
    try:
        delete_otps(user_id)
        print(user_id)
        accounts_to_delete = session.query(Account).filter_by(user_id=user_id).all()
        for account in accounts_to_delete:
            account_id = account.id
            delete_account(account_id)
        current_user.deleted_at = datetime.datetime.utcnow()
        session.add(current_user)
        session.commit()
    except Exception as e:
        session.rollback()
        raise e
    finally:
        session.close()
    return {"message": "User Deleted"}

@account_summary.route("/delete-account", methods=["POST"])
def delete_account(account_id=None):
    message = ""
    session = get_session()
    try:
        if account_id is None:
            req_data = request.get_json()
            if "account_id" not in req_data:
                message = "Account ID is required in the request"
                return jsonify({'message': message}), 400
            account_id = UUID(req_data["account_id"])
            print(account_id)
            curr_user = session.query(User).get(UUID(g.user_id))
            print("122222222")
            curr_account = session.query(Account).filter_by(id=account_id).one()
            print(str(curr_user.id))
            print(str(curr_account.user_id))
            if curr_user.id != curr_account.user_id:
                message = "Unauthorized Request: User is not authorized to delete this account"
                return jsonify({'message': message}), 401
        else:
            account_id = account_id
        print("Yooo")
        delete_transactions(account_id)
        print("Hi")
        account_to_delete = session.query(Account).filter_by(id=account_id).one()
        print("Hey")
        account_to_delete.deleted_at = datetime.datetime.utcnow()
        print("zzzz")
        session.add(account_to_delete)
        session.commit()
    except Exception as e:
        print("Hello1")
        session.rollback()
        message = "An error occurred while processing the request"
        return jsonify({'message': message}), 500
    finally:
        session.close()
    return jsonify({'message': 'Account Deleted Successfully'}), 200


def delete_transactions(account_id):
    session = get_session()
    try:
        transactions_to_delete = session.query(Transaction).filter_by(from_acc=account_id).all()
        for transaction in transactions_to_delete:
            transaction.deleted_at = datetime.datetime.utcnow()
            session.add(transaction)
        session.commit()
    except Exception as e:
        print("Hello2")
        session.rollback()
        raise e
    finally:
        session.close()
    return {"message": "Transaction Deleted"}

def delete_otps(user_id):
    session = get_session()
    try:
        otps_to_delete = session.query(OTP).filter_by(user_id=user_id).all()
        for otp in otps_to_delete:
            otp.deleted = True
            session.add(otp)
        session.commit()
    except Exception as e:
        session.rollback()
        raise e
    finally:
        session.close()
    return {"message": "OTPs Deleted"}
