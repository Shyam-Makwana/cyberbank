from flask import Blueprint, jsonify, request, g
from db.models import Account, User, Transaction, OTP
from db import get_session
from uuid import UUID, uuid4
from validators import validate_account_type
import datetime

account_summary = Blueprint("account_summary", __name__)

@account_summary.route("/get-data", methods=["GET"])
def get_data():
    try:
        session = get_session()
        user_id = g.user_id
        try:
            user_id = UUID(user_id)
        except ValueError:
            return jsonify({"message": "Invalid user ID"}), 400
        current_user = session.query(User).filter(
        User.id == user_id,
        User.deleted_at.is_(None)).first()
        if current_user is None:
            return jsonify({"message": "User not found"}), 404

        accounts = session.query(Account).filter(
        Account.user_id == current_user.id,
        Account.deleted_at.is_(None)).all()
        accounts_list = [account for account in accounts]
        return {"message": "Success", "data": [accounts_list, {"holder_name": current_user.first_name + " " + current_user.last_name}]}
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500
    finally:
        session.close()

@account_summary.route("/add-account", methods=["POST"])
def add_account():
    try:
        req_data = request.get_json()
        if not req_data or 'account_type' not in req_data:
            return jsonify({"message": "Incomplete account data provided"}), 400
        account_type = req_data["account_type"]
        session = get_session()
        is_valid, message = validate_account_type(account_type)
        if not is_valid:
            return jsonify({"message": message}), 400
        current_user = session.query(User).filter(
        User.id == UUID(g.user_id),
        User.deleted_at.is_(None)).first()
        if current_user is None:
            return jsonify({"message": "User not found"}), 404
        new_account = Account(user_id=current_user.id, type=account_type.upper(), balance=0.0)
        session.add(new_account)
        session.commit()
        return {"message": "Account created successfully"}, 201

    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500
    finally:
        session.close()

@account_summary.route("/delete-user", methods=["POST"])
def delete_user(user_id=None):
    try:
        if user_id is None:
            req_data = request.get_json()
            if "user_id" not in req_data:
                return jsonify({"message": "User ID is required in the request"}), 400
            user_id = UUID(req_data["user_id"])
        else:
            user_id = user_id
        session = get_session()
        current_user = session.query(User).filter(
            User.id == user_id,
            User.deleted_at.is_(None)).first()
        if current_user is None:
            return jsonify({"message": "User not found"}), 404

        delete_otps(user_id)
        accounts_to_delete = session.query(Account).filter_by(user_id=user_id).all()
        for account in accounts_to_delete:
            delete_account(account.id)

        current_user.deleted_at = datetime.datetime.utcnow()
        session.add(current_user)
        session.commit()
        return jsonify({"message": "User Deleted"}), 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500
    finally:
        session.close()

@account_summary.route("/delete-account", methods=["POST"])
def delete_account(account_id=None):
    try:
        session = get_session()
        if account_id is None:
            req_data = request.get_json()
            if "account_id" not in req_data:
                return jsonify({'message': "Account ID is required in the request"}), 400
            account_id = UUID(req_data["account_id"])
            if not isinstance(account_id, UUID):
                return jsonify({"message": "Invalid account ID format"}), 400
            curr_user = session.query(User).filter(
            User.id == UUID(g.user_id),
            User.deleted_at.is_(None)).first()
            if curr_user is None:
                return jsonify({"message": "User not found"}), 404
            curr_account = session.query(Account).filter_by(id=account_id).one()
            if curr_user.id != curr_account.user_id:
                return jsonify({'message': "Unauthorized Request: User is not authorized to delete this account"}), 401
        else:
            account_id = account_id
        delete_transactions(account_id)
        account_to_delete = session.query(Account).filter_by(id=account_id).one()
        account_to_delete.deleted_at = datetime.datetime.utcnow()
        session.add(account_to_delete)
        session.commit()
        return jsonify({'message': 'Account Deleted Successfully'}), 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500
    finally:
        session.close()

def delete_transactions(account_id):
    try:
        if not isinstance(account_id, UUID):
            return jsonify({"message": "Invalid account ID format"}), 400
        session = get_session()
        transactions_to_delete = session.query(Transaction).filter_by(from_acc=account_id).all()
        for transaction in transactions_to_delete:
            transaction.deleted_at = datetime.datetime.utcnow()
            session.add(transaction)
        session.commit()
        return {"message": "Transactions Deleted"}, 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500
    finally:
        session.close()

def delete_otps(user_id):
    try:
        if not isinstance(user_id, UUID):
            return jsonify({"message": "Invalid user ID format"}), 400
        session = get_session()
        otps_to_delete = session.query(OTP).filter_by(user_id=user_id).all()
        for otp in otps_to_delete:
            otp.deleted = True
            session.add(otp)
        session.commit()
        return {"message": "OTPs Deleted"}, 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500
    finally:
        session.close()