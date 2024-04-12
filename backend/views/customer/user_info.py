from flask import Blueprint, jsonify, g, request, current_app
from werkzeug.security import generate_password_hash, check_password_hash
from uuid import UUID, uuid4
import secrets
from ..auth.auth import send_email
from datetime import datetime, timedelta
from db.models import User, Role, Authorized, AuthorizedType
from validators import validate_name, validate_address, validate_city, validate_state, validate_zip_code, validate_password, validate_email
from db import get_session
from views.transactions.transaction import add_is_authorized, delete_keys
import os
user_info = Blueprint("user_info", __name__)


@user_info.route("/get-data", methods=["GET"])
def get_data():
    try:
        session = get_session()
        current_user = session.query(User).filter(
        User.id == UUID(g.user_id),
        User.deleted_at.is_(None)).first()
        if current_user is None:
            return jsonify({"message": "User not found"}), 404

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
        return jsonify({"message": "success", "data": data}), 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500   
    finally:
        session.close()     

@user_info.route("/update-profile", methods=["POST"])
def update_profile():
    try:
        session = get_session()
        data = request.get_json()
        if "user_id" in data:
            user_id = UUID(data.get('user_id'))
            incoming_user = session.query(User).filter(
            User.id == user_id,
            User.deleted_at.is_(None)).first()
            if incoming_user is None:
                return jsonify({"message": "User not found"}), 404

            user = session.query(User).filter(
            User.id == UUID(g.user_id),
            User.deleted_at.is_(None)).first()
            if user is None:
                return jsonify({"message": "User not found"}), 404

            if (user.role == "CUSTOMER" or user.role == "MERCHANT"):
                return jsonify({'message': "Unauthorized Request: User is not authorized to update this account"}), 401
            if (user.role == "EMPLOYEE" or user.role == "MANAGER"):
                authorized = session.query(Authorized).filter(
                Authorized.review_id == user_id,
                Authorized.auth_type == "PROFILE",
                Authorized.deleted_at.is_(None)).first()
                if authorized is None:
                    return jsonify({'message': "Unauthorized Request: User is not authorized to update this account"}), 401
        else:
            user_id = UUID(g.user_id)
        
        current_user = session.query(User).filter(
            User.id == user_id,
            User.deleted_at.is_(None)).first()

        if current_user is None:
            return jsonify({"message": "User not found"}), 404

        if 'first_name' in data:
            valid, message = validate_name(data['first_name'])
            if not valid:
                return jsonify({'message': message}), 400
            current_user.first_name = data['first_name']

        if 'last_name' in data:
            valid, message = validate_name(data['last_name'])
            if not valid:
                return jsonify({'message': message}), 400
            current_user.last_name = data['last_name']

        if 'address' in data:
            valid, message = validate_address(data['address'])
            if not valid:
                return jsonify({'message': message}), 400
            current_user.address = data['address']

        if 'city' in data:
            valid, message = validate_city(data['city'])
            if not valid:
                return jsonify({'message': message}), 400
            current_user.city = data['city']

        if 'state' in data:
            valid, message = validate_state(data['state'])
            if not valid:
                return jsonify({'message': message}), 400
            current_user.state = data['state']

        if 'zip_code' in data:
            valid, message = validate_zip_code(data['zip_code'])
            if not valid:
                return jsonify({'message': message}), 400
            current_user.zip_code = data['zip_code'] 
        session.commit()
        return {"message": "Profile updated successfully"}, 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500
    finally:
        session.close()
@user_info.route("/forgot-password", methods=["POST"])
def forgot_password():
    session = get_session()
    try:
        data = request.get_json()
        if not data or "user_id" not in data or not data['user_id']:
            return jsonify({"message": "Incomplete user data provided"}), 400
        user_id = UUID(data['user_id'])
        session = get_session()
        current_user = session.query(User).filter(
        User.id == user_id,
        User.deleted_at.is_(None)).first()
        if current_user is None:
            return jsonify({"message": "User not found"}), 404
        email = current_user.email_id
        reset_token = secrets.token_urlsafe(16)
        expiration_time = datetime.utcnow() + timedelta(minutes=15)
        current_user.reset_token = reset_token
        current_user.expiration_time = expiration_time
        session.commit()

        frontend_url = current_app.config["FRONTEND_API_URL"]
        reset_url = f"{frontend_url}/forgot-password/{reset_token}"
        send_email(email, "Password Reset Link from CyberBank", "Password Reset Link", "Click on the link below to reset your password. The link will be expired in 15 minutes.", reset_url)
        return jsonify({'message': 'Password reset instructions sent to your email.'}), 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": str(e)}), 500   
    finally:
        session.close()

@user_info.route("/reset-password", methods=["POST"])
def reset_password():
    session = get_session()
    try:
        data = request.get_json()
        if (not data) or ("reset_token" not in data) or (not data['reset_token']) or ("new_password" not in data) or ("confirm_new_password" not in data):
            return jsonify({"message": "Incomplete data provided"}), 400
        reset_token = data['reset_token']
        current_user = session.query(User).filter(
        User.reset_token == reset_token,
        User.expiration_time >= datetime.utcnow(),
        User.deleted_at.is_(None)).first()
        if current_user is None:
            return jsonify({"message": "Token Expired"}), 404
        
        if data.get('new_password') != data.get('confirm_new_password'):
             return jsonify({"message": "New Password and Confirm New Password fields should match"}), 400
        password_validation = validate_password(data.get('new_password'))
        if not password_validation[0]:
            return jsonify({"message": password_validation[1]}), 400
        new_password = data.get('new_password')
        current_user.password_hash = generate_password_hash(new_password, method='pbkdf2:sha256') 
        session.commit()
        return {"message": "Password Reset"}, 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500   
    finally:
        session.close()
        




@user_info.route("/update-password", methods=["POST"])
def update_password():
    try:
        session = get_session()
        data = request.get_json()
        if "curr_password" not in data or "new_password" not in data or "confirm_new_password" not in data:
                return {"message": "Required fields missing in the request data"}, 400

        current_user = session.query(User).filter(
        User.id == UUID(g.user_id),
        User.deleted_at.is_(None)).first()
        if current_user is None:
            return jsonify({"message": "User not found"}), 404

        curr_password = data['curr_password']
        new_password = data['new_password']
        confirm_new_password = data['confirm_new_password']

        if new_password != confirm_new_password:
            return {"message": "The new password and the confirmed new password do not match."}, 400
        if not check_password_hash(current_user.password_hash, curr_password):
            return {"message": "The current password you entered is incorrect."}, 400
        if new_password == curr_password:
            return {"message": "The new password must be different from the current password."}, 400

        valid, message = validate_password(new_password)
        if not valid:
            return jsonify({'message': message}), 400

        current_user.password_hash = generate_password_hash(new_password, method='pbkdf2:sha256') 
        session.commit()
        return jsonify({"message": "Password Updated"}), 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500   
    finally:
        session.close()

@user_info.route("/get-all", methods=["GET"])
def get_all():
    try:
        session = get_session()
        user_id = UUID(g.user_id)
        role_type = request.args.get('type')
        if role_type is None or role_type == "":
            return jsonify({"message": "no role type"}), 400

        current_user = session.query(User).filter(User.id == user_id, User.deleted_at.is_(None)).first()
        if current_user is None:
            return jsonify({"message": "no user found"}), 404
        if current_user.role == Role.MANAGER or current_user.role == Role.EMPLOYEE:
            # return all users form authorized table
            authorized_users = session.query(Authorized).filter(Authorized.auth_type == AuthorizedType.PROFILE).all()
            print("list of all authorized users", authorized_users, [auth.review_id for auth in authorized_users])
            all_users = session.query(User).filter(User.id.in_([auth.review_id for auth in authorized_users]), User.deleted_at.is_(None)).order_by(User.created_at.desc()).all()
            res = []
            for user in all_users:
                res.append(user.__dict__)
            res = delete_keys(res)
                # print(user.__dict__)
                # user.password_hash = ""
                # user.pii_id = ""
                # user.pii_type = ""
            # res = delete_keys(res)
            return jsonify({"message": "success", "data": res}), 200

        if current_user.role != Role.ADMIN:
            return jsonify({"message": "role type mismatched"}), 401
        is_deleted = request.args.get("is_deleted") == "True"
        if is_deleted:
            res = []
            deleted_users = session.query(Authorized).filter(Authorized.auth_type == AuthorizedType.DELETE).order_by(Authorized.created_at.desc()).all()
            for d in deleted_users:
                user_id = d.review_id
                u = session.query(User).filter(User.id == user_id, User.deleted_at.is_(None)).first()
                if u is None:
                    continue
                res.append(u)
            return jsonify({"message": "success", "data": res}), 200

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
        return jsonify({"message": "An error occurred while processing the request"}), 500

    finally:
        session.close()

@user_info.route("/contact", methods=["POST"])
def contact():
    try:
        data = request.get_json()
        email_validation = validate_email(data.get('email'))
        if not email_validation[0]:
            return jsonify({"message": email_validation[1]}), 400
        if not data.get("message"):
            return jsonify({"message": "Message is required"}), 400
        if not data.get("name"):
            return jsonify({"message": "Name is required"}), 400

        send_email(data["email"], "CyberBank - We have received your message", "Your message", data["message"], "")
        
        return jsonify({"message": "Thank you for contacting us. We have received your enquiry and will respond to you within 24 hours."}), 200
    except Exception as e:
        return jsonify({"message": "Failed to send your message. Please try again."}), 500
