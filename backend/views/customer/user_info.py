from flask import Blueprint, jsonify, g, request
from werkzeug.security import generate_password_hash, check_password_hash
from uuid import UUID, uuid4
from db.models import User, Role, Authorized, AuthorizedType
from db import get_session
from views.transactions.transaction import add_is_authorized
user_info = Blueprint("user_info", __name__)


@user_info.route("/get-data", methods=["GET"])
def get_data():
    session = get_session()
    try:
        current_user = session.query(User).filter(
        User.id == UUID(g.user_id),
        User.deleted_at.is_(None)).first()
        if current_user is None:
            return {"data": "No Such User Exists"}

        data = {
            "user_id": str(current_user.id).replace("-", ""),
            "email_id": current_user.email_id,
            "first_name": current_user.first_name,
            "last_name": current_user.last_name,
            "role": current_user.role.lower(),
            "dob": current_user.dob,
            "mobile_no": current_user.mobile_no,
            "address": current_user.address,
            "city": current_user.city,
            "state": current_user.state,
            "zip_code": current_user.zip_code,
        }
        return {"data": data}
    except Exception as e:
        session.rollback()
        raise e
    finally:
        session.close()    
        

@user_info.route("/update-profile", methods=["POST"])
def update_profile():
    message = ""
    session = get_session()
    data = request.get_json()
    if "user_id" in data:
        user_id = data.get('user_id')
        user = session.query(User).get(UUID(g.user_id))
        if (user.role == "CUSTOMER" or user.role == "MERCHANT") and (user.id != UUID(user_id)):
            message = "Unauthorized Request: User is not authorized to update this account"
            return jsonify({'message': message}), 401
    else:
        user_id = g.user_id
    current_user = session.query(User).get(UUID(user_id))
    if data.get('first_name') is not None:
        current_user.first_name = data.get('first_name')
    if data.get('last_name') is not None:
        current_user.last_name = data.get('last_name')
    if data.get('mobile_no') is not None:
        current_user.mobile_no = data.get('mobile_no')
    if data.get('address') is not None:
        current_user.address = data.get('address')
    if data.get('city') is not None:
        current_user.city = data.get('city')
    if data.get('state') is not None:
        current_user.state = data.get('state')   
    if data.get('zip_code') is not None:
        current_user.zip_code = data.get('zip_code') 
    session.commit()
    return {"message": "success"}

# Do Password Validation - not-empty/follows standards
@user_info.route("/update-password", methods=["POST"])
def update_password():
    session = get_session()
    data = request.get_json()
    
    current_user = session.query(User).get(UUID(g.user_id))
    curr_password = data['curr_password']
    new_password = data['new_password']
    confirm_new_password = data['confirm_new_password']

    if new_password != confirm_new_password:
        return {"message": "The new password and the confirmed new password do not match."}
    if not check_password_hash(current_user.password_hash, curr_password):
        return {"message": "The current password you entered is incorrect."}
    current_user.password_hash = generate_password_hash(new_password, method='pbkdf2:sha256') 
    session.commit()
    session.close()
    return {"message": "Password Updated"}

@user_info.route("/get-all", methods=["GET"])
def get_all():
    try:
        user_id = UUID(g.user_id)
        role_type = request.args.get('type')
        if role_type is None or role_type == "":
            return jsonify({"message": "no role type"}), 400

        session = get_session()
        current_user = session.query(User).filter(User.id == user_id, User.deleted_at.is_(None)).first()
        if current_user is None:
            return jsonify({"message", "no user found"}), 404
        if current_user.role == Role.MANAGER or current_user.role == Role.EMPLOYEE:
            # return all users form authorized table
            authorized_users = session.query(Authorized).filter(Authorized.auth_type == AuthorizedType.PROFILE).all()
            print("list of all authorized users", authorized_users, [auth.review_id for auth in authorized_users])
            all_users = session.query(User).filter(User.id.in_([auth.review_id for auth in authorized_users])).all()
            return jsonify({"message": "success", "data": all_users}), 200

        if current_user.role != Role.ADMIN:
            return jsonify({"message": "role type mismatched"}), 401
        if role_type == "All":
            all_users = session.query(User).filter(User.deleted_at.is_(None), User.role != Role.ADMIN).order_by(User.created_at.desc()).all()
            # print(type(all_users), all_users[0].__dict__)
            all_users = [user.__dict__ for user in all_users]
            all_users = add_is_authorized(all_users, AuthorizedType.PROFILE)
            return jsonify({"message": "success", "data": all_users}), 200
        else:
            role_type = Role(role_type.upper())
            all_users = session.query(User).filter(User.role == role_type, User.deleted_at.is_(None)).order_by(User.created_at.desc()).all()
            return jsonify({"message": "success", "data": all_users}), 200

    except Exception as e:
        print("error occurred", e)
        return jsonify({"error": e}), 500
