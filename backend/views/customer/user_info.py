from flask import Blueprint, jsonify, g, request
from werkzeug.security import generate_password_hash
from uuid import UUID, uuid4
from db.models import User
from db import get_session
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
            "user_id": current_user.id,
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
def update_data():
    session = get_session()
    data = request.get_json()
    current_user = session.query(User).get(UUID(g.user_id))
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
    if data.get('password') is not None:
        current_user.password_hash = generate_password_hash(data.get('password'), method='pbkdf2:sha256') 
    session.commit()
    return {"message": "success"}

@user_info.route("/get-all", methods=["GET"])
def get_all():
    session = get_session()
    data = session.query(User).order_by(User.created_at.desc()).all()
    return jsonify(data)
