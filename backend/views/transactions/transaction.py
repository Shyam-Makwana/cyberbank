from flask import Blueprint, jsonify
from flask import request
from db.models import Transaction, TransactionStatus, TransactionType, Account
from db import get_session
from sqlalchemy import select
import uuid
import traceback


transactions = Blueprint("transactions", __name__)

@transactions.route("/get-all", methods=["GET"])
def get_all():
    # TODO(ismail): add pagination, along with user_id check
    try:
        session = get_session()
        data = session.query(Transaction).filter(Transaction.status == TransactionStatus.REVIEW).order_by(Transaction.created_at.desc()).all()
        return jsonify(data)
    except Exception as e:
        print("error occurred", e)


@transactions.route("/create-transaction", methods=["POST"])
def create_transaction():
    # TODO(ismail): add validation for transaction
    try:
        req_data = request.get_json()
        from_acc = uuid.UUID(req_data.get("from_acc"))
        to_acc = uuid.UUID(req_data.get("to_acc"))
        transaction_type = getattr(TransactionType, req_data.get("type").upper())
        amount = float(req_data.get("amount"))
        status = TransactionStatus.REVIEW
        if transaction_type in [TransactionType.CREDIT, TransactionType.DEBIT] and from_acc != to_acc:
            print("not possible, credit & debit belongs to same account", from_acc, to_acc)
            return jsonify({"message": "error"})
        if transaction_type == TransactionType.INTERNAL and from_acc == to_acc:
            print("not possible, internal should be for different accounts", from_acc, to_acc)
            return jsonify({"message": "error"})
        transaction = Transaction(from_acc=from_acc, to_acc=to_acc, type=transaction_type, amount=amount, status=status)
        session = get_session()
        session.add(transaction)
        session.commit()
        return jsonify({"message": "success"})
    except Exception as e:
        print("error occurred", e)


@transactions.route("/approve-transaction", methods=["POST"])
def approve_transaction():
    # TODO(ismail): add validation for transaction, check for user role this to be accessed
    try:
        req_data = request.get_json()
        transaction_id = uuid.UUID(req_data.get("transaction_id"))
        session = get_session()
        res = session.execute(select(Transaction).where(Transaction.id == transaction_id)).all()
        if len(res) == 0:
            return jsonify({"message": "no such transaction exists"})
        transaction = res[0]._asdict()["Transaction"]
        if transaction.status != TransactionStatus.REVIEW:
            return jsonify({"message": "not an in progress transaction!"})
        if transaction.type in [TransactionType.CREDIT, TransactionType.DEBIT]:
            # self credit or debit, just update the balance
            res = session.execute(select(Account).where(Account.id == transaction.from_acc)).all()
            if len(res) == 0:
                print("not possible for transaction, acc not found", transaction)
                return jsonify({"message": "no such account exists"})
            account = res[0]._asdict()["Account"]
            account.balance += transaction.amount if transaction.type == TransactionType.CREDIT else -transaction.amount
            transaction.status = TransactionStatus.SUCCESS
            session.commit()
        else:
            res = session.execute(select(Account).where(Account.id == transaction.from_acc)).all()
            if len(res) == 0:
                print("not possible for transaction, from_acc not found", transaction)
                return jsonify({"message": "no such account exists"})
            from_account = res[0]._asdict()["Account"]
            res = session.execute(select(Account).where(Account.id == transaction.to_acc)).all()
            if len(res) == 0:
                print("not possible for transaction, to_acc not found", transaction)
                return jsonify({"message": "no such account exists"})
            to_account = res[0]._asdict()["Account"]
            if from_account.balance < transaction.amount:
                return jsonify({"message": "not enough balance!"})
            from_account.balance -= transaction.amount
            to_account.balance += transaction.amount
            transaction.status = TransactionStatus.SUCCESS
            session.commit()
        return jsonify({"message": "success"})
    except Exception as e:
        print("error occurred", traceback.print_exc())
        return jsonify({"message": "error"})

@transactions.route("/reject-transaction", methods=["POST"])
def reject_transaction():
    # TODO(ismail): add validation for transaction, check for user role this to be accessed
    try:
        req_data = request.get_json()
        transaction_id = uuid.UUID(req_data.get("transaction_id"))
        session = get_session()
        res = session.execute(select(Transaction).where(Transaction.id == transaction_id)).all()
        if len(res) == 0:
            return jsonify({"message": "no such transaction exists"})
        transaction = res[0]._asdict()["Transaction"]
        if transaction.status != TransactionStatus.REVIEW:
            return jsonify({"message": "not an in progress transaction!"})
        transaction.status = TransactionStatus.REJECT
        session.commit()
        return jsonify({"message": "success"})
    except Exception as e:
        print("error occurred", traceback.print_exc())
        return jsonify({"message": "error"})
