from flask import Blueprint, request, jsonify, current_app, g
from werkzeug.security import generate_password_hash, check_password_hash
from db.models import User, Role, Account, AccountType, OTP, OtpSource
from db import get_session
import requests
from uuid import UUID, uuid4
import MySQLdb
import os
from flask_jwt_extended import create_access_token
from datetime import datetime
import re
import uuid
from sqlalchemy import select, and_
import random
from mailersend import emails

auth = Blueprint("auth", __name__)

@auth.route("/temp", methods=["POST"])
def temp():
    return jsonify({"success": "temp called successfully.", "user_id": g.user_id}), 201

@auth.route("/signup", methods=["POST"])
def signup():
    data = request.get_json()
    session = get_session()
    hashed_password = generate_password_hash(data['password'], method='pbkdf2:sha256')
    date_object = datetime.strptime(data['dob'], "%m/%d/%Y").date().strftime("%Y-%m-%d")
    new_user = User(email_id=data['email_id'], password_hash=hashed_password, first_name=data['first_name'], last_name=data['last_name'], role=Role[data['role'].upper()], city=data['city'], state=data['state'], zip_code=data['zip_code'], address=data['address'], pii_id=data['id_number'], pii_type=data['id_type'], mobile_no=data['mobile_no'], dob=date_object)
    session.add(new_user)
    session.commit()
    for account_type in data['account_types']:
        new_account = Account(user_id=new_user.id, type=AccountType[account_type.upper()], balance=0.0)
        session.add(new_account)
        session.commit()
    send_email(new_user.email_id, new_user.first_name, new_user.last_name, "Hello, this is your User ID from CyberBank!", "This is your User ID: "+str(new_user.id)+"\nYou can log in to your account using the user_id provided along with the password you set.")
    return {"user": new_user.id}
    # captchaToken = request.json.get("captchaToken")
    # r = requests.get(
    #     f"https://www.google.com/recaptcha/api/siteverify?secret={os.getenv('SECRET_KEY')}&response={captchaToken}"
    # )
    # response = r.json()
    # print(response)
    

    # if response["success"] == True:
    #     return jsonify({"success": "Signup successfully."}), 201
    # else:
    #     return jsonify({"error": "Signup failed"}), 400


@auth.route("/login", methods=["POST"])
def login():
    # captchaToken = request.json.get("captchaToken")
    # r = requests.get(
    #     f"https://www.google.com/recaptcha/api/siteverify?secret={os.getenv('SECRET_KEY')}&response={captchaToken}"
    # )
    # response = r.json()\
    response = {
        "success": False
    }
    session = get_session()
    data = request.get_json()
    user_id = UUID(data['user_id'])
    password = data['password']
    current_user = session.query(User).filter(
    User.id == user_id,
    User.deleted_at.is_(None)).first()
    if current_user is None:
        response = {
            "success": False
        }
    else:
        if check_password_hash(current_user.password_hash, password):
            response = {
                "success": True
            }

    # role, name = "customer", "Lakshay"
    # user_id = str(user_id)
    # if str(user_id) == "52176356-f549-414a-ad03-24c9ed388b34":
    #     role, name = "admin", "Admin"
    
    if response["success"] == True:
        access_token = create_access_token(identity=user_id)
        return (
            jsonify(
                {"success": "Login successfully.", "access_token": access_token}
            ),
            201,
        )
    else:
        return jsonify({"error": "Login failed"}), 400

@auth.route("/generate-otp", methods=["POST"])
def generate_otp():
    data = request.get_json()
    user_id, otp_source = uuid.UUID(g.user_id), OtpSource(data.get("otp_source").upper())

    session = get_session()
    res = session.execute(select(User).where(User.id == user_id)).all()
    if len(res) != 1:
        print("user not found", res)
        return jsonify({"error": "user not found"}), 404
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
    send_email(user.email_id, user.first_name, user.last_name, "Hello, this is your OTP from CyberBank!", "This is your OTP "+ otp)
    return jsonify({"success": "OTP sent"})

@auth.route("/verify-otp", methods=["POST"])
def verify_otp():
    data = request.get_json()
    user_id, otp_source = uuid.UUID(g.user_id), OtpSource(data.get("otp_source").upper())
    req_otp = data.get("otp")
    session = get_session()
    res = session.execute(select(OTP).where(and_(OTP.user_id == user_id, OTP.otp_source == otp_source, OTP.deleted == None))).all()
    if len(res) == 0:
        print("no otp exists")
        return jsonify({"error": "Failed to verify OTP"}), 404
    otp_obj = res[0]._asdict()["OTP"]
    print("got my otp", otp_obj)
    if otp_obj.otp != req_otp:
        return jsonify({"error": "Failed to verify OTP"}), 404
    otp_obj.deleted = True
    session.commit()
    return jsonify({"success": "OTP verified"})

def send_email(email, first_name, last_name, subject, body):
    # TODO(ismail) move the following token to .env file
    mailer = emails.NewEmail(os.getenv('EMAIL_TOKEN'))
    mail_body = {}

    mail_from = {
        "name": "CyberBank Team",
        "email": "info@trial-3z0vkloj6dpg7qrx.mlsender.net",
    }

    recipients = [
        {
            "name": first_name + " " + last_name,
            "email": email,
        }
    ]

    reply_to = {
        "name": "Name",
        "email": "reply@domain.com",
    }

    mailer.set_mail_from(mail_from, mail_body)
    mailer.set_mail_to(recipients, mail_body)
    mailer.set_subject(subject, mail_body)
    mailer.set_html_content(body, mail_body)
    mailer.set_plaintext_content(body, mail_body)
    mailer.set_reply_to(reply_to, mail_body)

    # using print() will also return status code and data
    print("result of emailing", mailer.send(mail_body))