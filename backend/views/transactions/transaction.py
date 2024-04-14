from flask import Blueprint, jsonify, g
from flask import request
from db.models import Transaction, TransactionStatus, TransactionType, Account, User, Role, ReviewStatus, Authorized, AuthorizedType, CollectRequest
from db import get_session
from sqlalchemy import select, or_, and_
import uuid
import traceback
from views.auth.auth import verify_otp


transactions = Blueprint("transactions", __name__)

@transactions.route("/get-all", methods=["GET"])
def get_all():
    # TODO(ismail): add pagination, along with user_id check
    try:
        session = get_session()
        user_id = uuid.UUID(g.user_id)
        print("this was user_id", g.user_id)
        user_resp = session.execute(select(User).where(User.id == user_id).order_by(User.created_at.desc())).all()
        if len(user_resp) != 1:
            return jsonify({"message": "no user found!"}), 404
        user = user_resp[0]._asdict()["User"]
        query_status = request.args.get('status')
        print("processing user", user, user.role)
        if user.role == Role.ADMIN:
            print("inside admin", user_id)
            if query_status is None or query_status == "":
                return jsonify({"message": "query params invalid"}), 400
            if query_status == "All":
                    data = session.execute(select(Transaction).where(Transaction.type != TransactionType.PAYMENT).
                        order_by(Transaction.created_at.desc())).all()
                    data = [row._asdict()["Transaction"].__dict__ for row in data]
            else:
                tran_status = TransactionStatus(query_status.upper())
                data = session.execute(select(Transaction).where(and_(Transaction.status == tran_status, Transaction.type != TransactionType.PAYMENT)).
                                                                     order_by(Transaction.created_at.desc())).all()
                data = [row._asdict()["Transaction"].__dict__ for row in data]
            data = add_is_authorized(data, AuthorizedType.TRANSACTION)
            return jsonify({"message": "success", "data": data}), 200
        elif user.role == Role.EMPLOYEE:
            data = session.execute(select(Transaction).where(and_(Transaction.status == TransactionStatus.REVIEW, Transaction.amount <= float(10000))).order_by(Transaction.created_at.desc())).all()
            data = [row._asdict()["Transaction"] for row in data]
            return jsonify({"message": "success", "data": data}), 200
        elif user.role == Role.MANAGER:
            data = session.execute(select(Transaction).where(and_(Transaction.status == TransactionStatus.REVIEW, Transaction.amount > float(10000))).order_by(Transaction.created_at.desc())).all()
            data = [row._asdict()["Transaction"] for row in data]
            return jsonify({"message": "success", "data": data}), 200
        data = {}
        acc_resp = session.execute(select(Account).where(Account.user_id == user_id).order_by(Account.created_at.desc())).all()
        if len(acc_resp) == 0:
            return jsonify({"message": "no account found!"}), 404
        acc_ids = []
        for acc in acc_resp:
            acc_ids.append(acc._asdict()["Account"].id)
        if user.role == Role.CUSTOMER or user.role == Role.MERCHANT:
            data = session.execute(select(Transaction).where(or_(Transaction.from_acc.in_(acc_ids), Transaction.to_acc.in_(acc_ids))).
                                   order_by(Transaction.created_at.desc())).all()
            data = [row._asdict()["Transaction"].__dict__ for row in data]
            data = add_is_authorized(data, AuthorizedType.TRANSACTION)
        return jsonify({"message": "success", "data": data}), 200
    except Exception as e:
        print("error occurred", e, type(e), str(e))
        return jsonify({"message": str(e)}), 500
    finally:
        session.close()


@transactions.route("/create-transaction", methods=["POST"])
def create_transaction(user_id = None, from_acc = None, to_acc = None, amount = None, otp = None, otp_source = None):
    # TODO(ismail): add validation for transaction
    try:
        session = get_session()
        is_collect = False
        if from_acc:
            _, status = verify_otp(user_id, otp, otp_source.upper())
            if status != 200:
                return jsonify({"message": "Failed to verify OTP"}), 400
            is_collect = True
            transaction = Transaction(from_acc=from_acc, to_acc=to_acc, type=TransactionType.PAYMENT, amount=amount, status=TransactionStatus.REVIEW)
            session.add(transaction)
            session.commit()
            # print("completed transaction addition", transaction)
            return [transaction.id, 200]
        user_id = uuid.UUID(g.user_id)
        req_data = request.get_json()
        from_acc = uuid.UUID(req_data.get("from_acc"))
        to_acc = uuid.UUID(req_data.get("to_acc"))
        transaction_type = getattr(TransactionType, req_data.get("type").upper())
        amount = float(req_data.get("amount"))
        if amount <= 0:
            print("amount should be greater than 0", amount)
            return jsonify({"message": "Amount should be greater than 0"}), 400
        status = TransactionStatus.REVIEW
        otp = req_data.get("otp")
        otp_source = req_data.get("otp_source").upper()
        if not is_collect:
            acc = session.query(Account).get(from_acc)
            if acc is None or acc.user_id != user_id:
                print("real account se aao", acc, user_id)
                return jsonify({"message": "error"}), 400

        if transaction_type in [TransactionType.CREDIT, TransactionType.DEBIT] and from_acc != to_acc:
            print("not possible, credit & debit belongs to same account", from_acc, to_acc)
            return jsonify({"message": "Not possible, credit & debit belongs to same account"}), 400
        print(transaction_type, TransactionType.TRANSFER, from_acc, to_acc)
        if transaction_type in [TransactionType.TRANSFER, TransactionType.PAYMENT] and from_acc == to_acc:
            return jsonify({"message": "Not possible, transfer & payment should be from different accounts"}), 400
        _, status_code = verify_otp(user_id, otp, otp_source)
        if status_code != 200:
            return jsonify({"message": "Failed to verify OTP"}), 400
        transaction = Transaction(from_acc=from_acc, to_acc=to_acc, type=transaction_type, amount=amount, status=status)
        session = get_session()
        session.add(transaction)
        session.commit()
        return jsonify({"message": "Transaction in review. Please wait for approval."}), 200
    except Exception as e:
        print("error occurred", e)
        return jsonify({"message": "Something went wrong"}), 500
    finally:
        session.close()


@transactions.route("/approve-transaction", methods=["POST"])
def approve_transaction(tran_id=None):
    # TODO(ismail): add validation for transaction, check for user role this to be accessed
    try:
        session = get_session()
        req_data = request.get_json()
        transaction_id = None
        if tran_id:
            transaction_id = tran_id
        else:
            transaction_id = uuid.UUID(req_data.get("transaction_id"))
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
        return jsonify({"message": "Transaction approved"}), 200
    except Exception as e:
        print("error occurred", traceback.print_exc())
        return jsonify({"message": "error"})
    finally:
        session.close()

@transactions.route("/reject-transaction", methods=["POST"])
def reject_transaction(tran_id=None):
    # TODO(ismail): add validation for transaction, check for user role this to be accessed
    try:
        session = get_session()
        req_data = request.get_json()
        transaction_id = None
        if tran_id:
            transaction_id = tran_id
        else:
            transaction_id = uuid.UUID(req_data.get("transaction_id"))
        res = session.execute(select(Transaction).where(Transaction.id == transaction_id)).all()
        if len(res) == 0:
            return jsonify({"message": "no such transaction exists"})
        transaction = res[0]._asdict()["Transaction"]
        if transaction.status != TransactionStatus.REVIEW:
            return jsonify({"message": "not an in progress transaction!"})
        transaction.status = TransactionStatus.REJECT
        session.commit()
        return jsonify({"message": "Transaction rejected"}), 200
    except Exception as e:
        print("error occurred", traceback.print_exc())
        return jsonify({"message": "error"})
    finally:
        session.close()

@transactions.route("/review-transaction", methods=["POST"])
def review_transaction():
    try:
        session = get_session()
        user_id = uuid.UUID(g.user_id)
        user = session.query(User).filter(User.id == user_id, User.deleted_at.is_(None)).first()
        req_data = request.get_json()
        transaction_id = uuid.UUID(req_data.get("transaction_id"))
        if user.role == Role.CUSTOMER:
            transaction = session.query(Transaction).filter(Transaction.id == transaction_id, Transaction.deleted_at.is_(None)).first()
            if transaction is None:
                return jsonify({"message": "no transaction found!"}), 404
         
            if transaction.reviewed_status != ReviewStatus.NOT_INITIATED:
                return jsonify({"message": "transaction already initiated!"}), 400

            account = session.query(Account).filter(Account.id.in_([transaction.from_acc, transaction.to_acc]), Account.deleted_at.is_(None)).first()
            if account is None:
                return jsonify({"message": "no account found!"}), 404
            print("found user", user)
            if account.user_id != user.id:
                print("account ", account, user)
                return jsonify({"message": "account info doesn't match"}), 400

            transaction.reviewed_status = ReviewStatus.PENDING
            session.commit()
            return jsonify({"message": "Transaction in review state"}), 200
        elif user.role == Role.MANAGER or user.role == Role.EMPLOYEE:
            print("inside for manager")
            transaction = session.query(Transaction).filter(Transaction.id == transaction_id, Transaction.deleted_at.is_(None)).first()
            if transaction is None:
                return jsonify({"message": "no transaction found!"}), 404
         
            if transaction.reviewed_status != ReviewStatus.PENDING:
                return jsonify({"message": "transaction not in pending!"}), 400
            transaction.reviewed_status = ReviewStatus.COMPLETED
            session.add(transaction)
            session.commit()
            return jsonify({"message": "Transaction reviewed"}), 200
    except Exception as e:
        print("error occurred", e)
        return jsonify({"message": "internal server error"}), 500
    finally:
        session.close()


@transactions.route("/get-pending", methods=["GET"])
def get_pending():
    try:
        session = get_session()
        transactions = session.query(Transaction).filter(Transaction.reviewed_status == ReviewStatus.PENDING, Transaction.deleted_at.is_(None)).order_by(Transaction.created_at.desc()).all()
        return jsonify({"message": "success", "data": transactions}), 200
    except Exception as e:
        print("error occurred", e)
        return jsonify({"message": "internal server error"}), 500
    finally:
        session.close()
    

@transactions.route("/get-authorized", methods=["GET"])
def get_authorized_transactions():
    try:
        session = get_session()
        auth_trans = session.query(Authorized).filter(Authorized.auth_type == AuthorizedType.TRANSACTION).order_by(Authorized.created_at.desc()).all()
        transactions = session.query(Transaction).filter(Transaction.id.in_([at.review_id for at in auth_trans])).order_by(Transaction.created_at.desc()).all()
        return jsonify({"message": "success", "data": transactions}), 200
    except Exception as e:
        print("error occurred", e)
        return jsonify({"message": "internal server error"}), 500
    finally:
        session.close()
    

@transactions.route("/collect-request", methods=["POST"])
def initiate_collect_request():
    try:
        session = get_session()
        merchant_id = uuid.UUID(g.user_id)
        req_data = request.get_json()
        customer_acc = uuid.UUID(req_data.get("customer_account"))
        merchant_acc = uuid.UUID(req_data.get("merchant_account"))
        amount = float(req_data.get("amount"))
        otp = req_data.get("otp")
        otp_source = req_data.get("otp_source")
        if amount <= 0:
            print("amount should be greater than 0", amount)
            return jsonify({"message": "Amount should be greater than 0"}), 400
        account_res = session.query(Account).get(customer_acc)
        if account_res is None:
            print("no account for customer found")
            return jsonify({"message": "Account doesn't exists"}), 400
        customer_id = account_res.user_id

        customer_user = session.query(User).get(customer_id)
        if customer_user.role == "MERCHANT":
            return jsonify({"message": "Payment can only be done to customer account"}), 400
        
        account_res = session.query(Account).get(merchant_acc)
        if account_res is None:
            print("no account for merchant found")
            return jsonify({"message": "Account doesn't exists"}), 400
        merchant_id_acc = account_res.user_id
        if merchant_id_acc != merchant_id:
            print("real id se aao merchant babu")
            return jsonify({"message": "please don't mess with the system"}), 400
    
        transaction_id, status_code = create_transaction(merchant_id, customer_acc, merchant_acc, amount, otp, otp_source.upper())
        if status_code != 200:
            return jsonify({"message": "Failed to verify OTP"}), 400
        
        collect = CollectRequest(merchant_id=merchant_id, customer_id=customer_id, transaction_id=transaction_id)
        session.add(collect)
        session.commit()
        return jsonify({"message": "Transaction in review. Please wait for approval from Customer"}), 200

    except Exception as e:
        print("error occurred", e)
        return jsonify({"message": "error occurred while initiating collect request"}), 500
    finally:
        session.close()

@transactions.route("/collect-request", methods=["GET"])
def get_collect_requests():
    try:
        session = get_session()
        user_id = uuid.UUID(g.user_id)
        current_user = session.query(User).get(user_id)
        collect_requests = []
        if current_user.role == Role.MERCHANT:
            collect_requests = session.query(CollectRequest).filter(CollectRequest.merchant_id == user_id).order_by(CollectRequest.created_at.desc()).all()
        else:
            collect_requests = session.query(CollectRequest).filter(CollectRequest.customer_id == user_id).order_by(CollectRequest.created_at.desc()).all()
        res = []
        for cq in collect_requests:
            print("tran_id", cq.transaction_id)
            tran_res = session.query(Transaction).get(cq.transaction_id)
            res.append({
                "id": cq.id,
                "merchant_id": cq.merchant_id,
                "customer_id": cq.customer_id,
                "transaction": tran_res
            })
        session.commit()
        return jsonify({"message": "success", "data": res}), 200

    except Exception as e:
        print("error occurred", e)
        return jsonify({"message": "error occurred while initiating collect request"}), 500
    finally:
        session.close()

@transactions.route("/update-collect-request", methods=["POST"])
def approve_collect_request():
    try:
        session = get_session()
        user_id = uuid.UUID(g.user_id)
        req_data = request.get_json()
        collect_id = uuid.UUID(req_data.get("id"))
        collect_res = session.query(CollectRequest).get(collect_id)
        update_type = str(req_data.get("update_type")).upper()
        if collect_res.customer_id != user_id:
            print("invalid customer", collect_res, user_id)
        otp = req_data.get("otp")
        otp_source = req_data.get("otp_source")

        _, status_code = verify_otp(user_id, otp, otp_source.upper())
        if status_code != 200:
            return jsonify({"message": "Failed to verify OTP"}), 400
        
        if update_type == "APPROVE":
            return approve_transaction(collect_res.transaction_id)
        else:
            return reject_transaction(collect_res.transaction_id)

    except Exception as e:
        print("error occurred", e)
        return jsonify({"message": "error occurred while initiating collect request"}), 500
    finally:
        session.close()

def add_is_authorized(data, auth_type):
    try:
        session = get_session()
        auth_trans = session.query(Authorized).filter(Authorized.auth_type == auth_type).order_by(Authorized.created_at.desc()).all()

        for d in data:
            added = False
            for at in auth_trans:
                if d["id"] == at.review_id:
                    d["is_authorized"] = True
                    added = True
                    break
            if not added:
                d["is_authorized"] = False
        data = delete_keys(data)
        return data
    except Exception as e:
        print("error occurred during is auth key", e)
        return {}
    finally:
        session.close()

def delete_keys(data):
    keys_to_delete = ["pii_id", "pii_type", "password_hash", "_sa_instance_state"]
    for d in data:
        for k in keys_to_delete:
            if k in d:
                del d[k]
    return data