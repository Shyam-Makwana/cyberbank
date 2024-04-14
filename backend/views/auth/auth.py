from flask import Blueprint, request, jsonify, current_app, g, render_template
from werkzeug.security import generate_password_hash, check_password_hash
from db.models import User, Role, Account, AccountType, OTP, OtpSource, Authorized, AuthorizedType
from validators import *
from db import get_session
from uuid import UUID, uuid4
import os
import requests
from flask_jwt_extended import create_access_token
from datetime import datetime
import uuid
from sqlalchemy import select, and_
import random
from flask_mail import Mail, Message

auth = Blueprint("auth", __name__)

def verify_captcha(captcha_token):
    CAPTCHA_SECRET_KEY = current_app.config["CAPTCHA_SECRET_KEY"]
    r = requests.get(
        f"https://www.google.com/recaptcha/api/siteverify?secret={CAPTCHA_SECRET_KEY}&response={captcha_token}"
    )
    response = r.json()
    return response

@auth.route("/signup", methods=["POST"])
def signup():
    session = get_session()
    try:
        data = request.get_json()

        if not data:
            return jsonify({"message": "Incomplete signup data provided"}), 400

        if "captcha_token" not in data:
            return jsonify({"message": "Invalid Captcha"}), 400

        response = verify_captcha(data.get("captcha_token"))

        if response["success"] == False:
            return jsonify({"message": "Invalid Captcha"}), 400

        is_internal_signup = data.get('role').upper() == "ADMIN"

        # Validate master password if it is internal sign up
        if is_internal_signup:
            master_password_validation = validate_master_password(data.get('master_password'))
            if not master_password_validation[0]:
                return jsonify({"message": master_password_validation[1]}), 400

        # Validate email
        email_validation = validate_email(data.get('email_id'))
        if not email_validation[0]:
            return jsonify({"message": email_validation[1]}), 400

        # Validate password
        password_validation = validate_password(data.get('password'))
        if not password_validation[0]:
            return jsonify({"message": password_validation[1]}), 400
        if data.get('password') != data.get('confirm_password'):
             return jsonify({"message": "Password and Confirm Password field should match"}), 400

        # Validate name
        firs_name_validation = validate_name(data.get('first_name'))
        if not firs_name_validation[0]:
            return jsonify({"message": firs_name_validation[1]}), 400
        last_name_validation = validate_name(data.get('last_name'))
        if not last_name_validation[0]:
            return jsonify({"message": last_name_validation[1]}), 400

        # Validate role
        role_validation = validate_role(data.get('role'))
        if not role_validation[0]:
            return jsonify({"message": role_validation[1]}), 400

        # Validate city
        city_validation = validate_city(data.get('city'))
        if not city_validation[0]:
            return jsonify({"message": city_validation[1]}), 400

        # Validate state
        state_validation = validate_state(data.get('state'))
        if not state_validation[0]:
            return jsonify({"message": state_validation[1]}), 400

        # Validate zip code
        zip_code_validation = validate_zip_code(data.get('zip_code'))
        if not zip_code_validation[0]:
            return jsonify({"message": zip_code_validation[1]}), 400

        # Validate address
        address_validation = validate_address(data.get('address'))
        if not address_validation[0]:
            return jsonify({"message": address_validation[1]}), 400

        # Validate PII ID
        pii_id_validation = validate_pii_id(data.get('id_number'))
        if not pii_id_validation[0]:
            return jsonify({"message": pii_id_validation[1]}), 400

        # Validate PII type
        pii_type_validation = validate_pii_type(data.get('id_type'))
        if not pii_type_validation[0]:
            return jsonify({"message": pii_type_validation[1]}), 400

        # Validate mobile number
        mobile_no_validation = validate_mobile_no(data.get('mobile_no'))
        if not mobile_no_validation[0]:
            return jsonify({"message": mobile_no_validation[1]}), 400

        # Validate date of birth
        dob_validation = validate_dob(data.get('dob'))
        if not dob_validation[0]:
            return jsonify({"message": dob_validation[1]}), 400

        # Validate account types if it is not internal sign up
        if data.get('role').upper() in ["CUSTOMER", "MERCHANT"]:
            account_types = data.get('account_types', [])
            for account_type in account_types:
                account_type_validation = validate_account_type(account_type)
                if not account_type_validation[0]:
                    return jsonify({"message": account_type_validation[1]}), 400
        
        existing_user_email = session.query(User).filter(
        User.email_id == data['email_id'],
        User.deleted_at.is_(None)
        ).first()
        existing_user_phone = session.query(User).filter_by(mobile_no=data['mobile_no']).first()
        if existing_user_email:
            return jsonify({"message": "User with this email already exists"}), 400
        if existing_user_phone:
            return jsonify({"message": "User with this phone number already exists"}), 400


        hashed_password = generate_password_hash(data['password'], method='pbkdf2:sha256')
        date_object = datetime.strptime(data['dob'], "%m/%d/%Y").date().strftime("%Y-%m-%d")

        
        new_user = User(
            email_id=data['email_id'],
            password_hash=hashed_password,
            first_name=data['first_name'],
            last_name=data['last_name'],
            role=Role[data['role'].upper()],
            city=data['city'],
            state=data['state'],
            zip_code=data['zip_code'],
            address=data['address'],
            pii_id=data['id_number'],
            pii_type=data['id_type'],
            mobile_no=data['mobile_no'],
            dob=date_object
        )

        session.add(new_user)
        session.commit()

        if data.get('role').upper() in ["CUSTOMER", "MERCHANT"]:
            for account_type in data.get('account_types', []):
                new_account = Account(
                    user_id=new_user.id,
                    type=AccountType[account_type.upper()],
                    balance=0.0
                )
                session.add(new_account)
                session.commit()

        # Send confirmation email
        send_email(new_user.email_id, "User ID from CyberBank", "User ID", "Hello, this is your User ID from CyberBank.\n You can log in to your account using the User ID provided along with the password you set.", str(new_user.id).replace("-", ""))

        return jsonify({"message": "User ID sent to your email"}), 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500
    finally:
        session.close()

@auth.route("/login", methods=["POST"])
def login():
    try:
        session = get_session()
        data = request.get_json()
        if not data or 'user_id' not in data or 'password' not in data:
            return jsonify({"message": "Incomplete login data provided"}), 400

        if "captcha_token" not in data:
            return jsonify({"message": "Invalid Captcha"}), 400

        response = verify_captcha(data.get("captcha_token"))

        if response["success"] == False:
            return jsonify({"message": "Invalid Captcha"}), 400

        user_id_str = data['user_id']
        try:
            user_id = UUID(user_id_str)
        except ValueError:
            return jsonify({"message": "Invalid user ID"}), 400
        current_user = session.query(User).filter(
        User.id == user_id,
        User.deleted_at.is_(None)).first()
        if current_user is None:
            return jsonify({"message": "User not found"}), 404

        # Validate password
        password = data['password']
        if not check_password_hash(current_user.password_hash, password):
            return jsonify({"message": "Incorrect password"}), 401

        # If user and password are valid, generate access token
        generate_otp(user_id, OtpSource.LOGIN)
        return jsonify({"message": "OTP sent to your email"}), 200
    except Exception as e:
        session.rollback()
        return jsonify({"message": "An error occurred while processing the request"}), 500
    finally:
        session.close()
        
@auth.route("/generate-otp", methods=["POST"])
def generate_otp(user_id=None, otp_source=None):
    try:
        data = request.get_json()
        if user_id is None:
            user_id = uuid.UUID(g.user_id)
            otp_source = OtpSource(data.get("otp_source").upper())

        session = get_session()
        res = session.execute(select(User).where(User.id == user_id)).all()
        if len(res) != 1:
            print("user not found", res)
            return jsonify({"message": "user not found"}), 404
        user = res[0]._asdict()["User"]

        res = session.execute(select(OTP).where(and_(OTP.user_id == user_id, OTP.otp_source == otp_source, OTP.deleted == None))).all()
        otp = ""
        if len(res) == 0:
            otp = str(random.randint(100000, 999999))
            o = OTP(user_id=user_id, otp=otp, otp_source=otp_source)
            session.add(o)
            session.commit()
        else:
            otp = res[0]._asdict()["OTP"].otp
        if otp_source == "LOGIN":
            send_email(user.email_id, "Login OTP from CyberBank", "Login OTP", "Please use the OTP code provided below to login into your account.", otp)
        else:
            send_email(user.email_id, "Transaction OTP from CyberBank", "Transaction OTP", "Please use the OTP code provided below to verify your transaction.", otp)
        return jsonify({"message": "OTP sent to your email"})
    except Exception as e:
        print("This is the error: ", e)
        return jsonify({"message": "internal server error"}), 500

@auth.route("/verify-otp", methods=["POST"])
def verify_otp(user_id = None, otp = None, otp_source=None):
    try:
        data = request.get_json()
        if user_id is not None:
            req_otp = otp
            otp_source = OtpSource(otp_source)
        else:
            user_id = uuid.UUID(g.user_id)
            otp_source = OtpSource(data.get("otp_source").upper())
            req_otp = data.get("otp")
        session = get_session()
        res = session.execute(select(OTP).where(and_(OTP.user_id == user_id, OTP.otp_source == otp_source, OTP.deleted == None))).all()
        if len(res) == 0:
            print("no otp exists")
            return jsonify({"message": "Failed to verify OTP"}), 404
        otp_obj = res[0]._asdict()["OTP"]
        print("got my otp", otp_obj)
        if otp_obj.otp != req_otp:
            return jsonify({"message": "Failed to verify OTP"}), 404
        otp_obj.deleted = True
        session.commit()
        return jsonify({"message": "OTP verified"}), 200
    except Exception as e:
        print("This is the error: ", e)
        return jsonify({"message": "internal server error"}), 500

@auth.route("/random", methods=["POST"])
def random_func():
    data = request.get_json()
    pswd = data["password"]
    for i in range(0, 10):
        generate_password_hash(pswd)
    return jsonify({"message": "generated pass many times"}), 200

    

@auth.route("/verify-login-otp", methods=["POST"])
def verify_login_otp():
    try:
        data = request.get_json()
        user_id, otp_source = UUID(data.get("user_id")), OtpSource(data.get("otp_source").upper())
        req_otp = data.get("otp")
        session = get_session()
        res = session.execute(select(OTP).where(and_(OTP.user_id == user_id, OTP.otp_source == otp_source, OTP.deleted == None))).all()
        if len(res) == 0:
            print("no otp exists")
            return jsonify({"message": "Failed to verify OTP"}), 404
        otp_obj = res[0]._asdict()["OTP"]
        print("got my otp", otp_obj)
        if otp_obj.otp != req_otp:
            return jsonify({"message": "Failed to verify OTP"}), 404
        otp_obj.deleted = True
        session.commit()
        access_token = create_access_token(identity=str(user_id))
        return jsonify({"message": "OTP verified", "data": {"access_token": access_token}}), 200
    except Exception as e:
        print("This is the error: ", e)
        return jsonify({"message": "internal server error"}), 500

def send_email(recipient, subject, title, body, content):
    mail = Mail(current_app)
    msg = Message(
        subject, sender=current_app.config["MAIL_USERNAME"], recipients=[recipient]
    )
    data = {"title": title, "body": body, "content": content}

    msg.html = render_template("email.html", data=data)

    try:
        mail.send(msg)
        return jsonify({"message": "OTP sent"})
    except Exception as e:
        print("This is the error: ", e)
        return jsonify({"message": "The email was not sent"})

@auth.route("/authorize-profile-transaction", methods=["POST"])
def authorize_profile_transaction():
    try:
        user_id = UUID(g.user_id)
        session = get_session()
        data = request.get_json()
        auth_type = str(data.get("auth_type").upper())
        if auth_type not in ["TRANSACTION", "PROFILE", "DELETE"]:
            return jsonify({"message": "not supported auth_type"}), 400
        if auth_type == "TRANSACTION":
            id = UUID(data.get("id"))
            auth_obj = session.query(Authorized).filter(Authorized.review_id == id, Authorized.auth_type == AuthorizedType.TRANSACTION).first()
            if auth_obj is not None:
                print("auth obj exists", auth_obj)
                return jsonify({"message": "already authorized"}), 400
            else:
                auth_obj = Authorized(review_id=id, auth_type=AuthorizedType.TRANSACTION, authorized_by=user_id)
                print("adding new auth obj", auth_obj)
                session.add(auth_obj)
                session.commit()
                return jsonify({"message": "Transaction authorized"}), 200

        elif auth_type == "PROFILE":
            id = UUID(data.get("id"))
            auth_obj = session.query(Authorized).filter(Authorized.review_id == id, Authorized.auth_type == AuthorizedType.PROFILE).first()
            if auth_obj is not None:
                print("auth obj exists", auth_obj)
                return jsonify({"message": "already authorized"}), 400
            else:
                auth_obj = Authorized(review_id=id, auth_type=AuthorizedType.PROFILE, authorized_by=user_id)
                print("adding new auth obj", auth_obj)
                session.add(auth_obj)
                session.commit()
                return jsonify({"message": "Profile authorized"}), 200
        else:
            auth_entry = session.query(Authorized).filter(Authorized.review_id == user_id, Authorized.auth_type == AuthorizedType.DELETE).first()
            if auth_entry is not None:
                return jsonify({"message": "Delete request already in review"}), 400
            auth_obj = Authorized(review_id=user_id, auth_type=AuthorizedType.DELETE, authorized_by=user_id)
            session.add(auth_obj)
            session.commit()
            return jsonify({"message": "Delete profile request initiated. Please wait for approval."}), 200

    except Exception as e:
        print("This is the error: ", e)
        return jsonify({"message": "internal server error"}), 500