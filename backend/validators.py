from flask import current_app
import re
from datetime import datetime, timedelta
from enum import Enum
from db.models import Role, IDType, AccountType
from static.data.us_states import us_states
import os

# class Role(Enum):
#     CUSTOMER = "CUSTOMER"
#     EMPLOYEE = "EMPLOYEE"
#     MERCHANT = "MERCHANT"
#     ADMIN = "ADMIN"
#     MANAGER = "MANAGER"


def validate_email(email):
    if not email:
        return [False, "Email cannot be empty"]
    email_regex = r"^[\w\.\+-]+@[\w\.-]+\.\w+$"
    if re.match(email_regex, email):
        return [True, "success"]
    else:
        return [False, "Invalid email id"]


def validate_master_password(master_password):
    if not master_password:
        return [False, "Master Password cannot be empty"]
    if master_password != current_app.config["MASTER_PASSWORD"]:
        return [False, "Incorrect master password"]
    return [True, "success"]


def validate_password(password):
    if not password:
        return [False, "Password cannot be empty"]
    password_regex = r"^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{10,}$"
    if re.match(password_regex, password):
        return [True, "success"]
    else:
        return [
            False,
            "The password must be at least 10 characters long and contain at least one uppercase letter, one lowercase letter, one digit, and one special character",
        ]


def validate_name(name):
    if not name:
        return [False, "Name cannot be empty"]
    if not name.isalpha():
        return [False, "Name can only contain alphabetic characters"]
    return [True, "success"]


def validate_role(role):
    if not role:
        return [False, "Role cannot be empty"]
    if not role.upper() in [r.value for r in Role]:
        return [False, "Invalid Role"]
    return [True, "success"]


def validate_city(city):
    if not city:
        return [False, "City cannot be empty"]
    if not city.isalpha():
        return [False, "City can only contain alphabetic characters"]
    return [True, "success"]


def validate_state(state):
    if not state:
        return [False, "State cannot be empty"]
    if not state.isalpha():
        return [False, "State can only contain alphabetic characters"]
    if state.lower() not in us_states:
        return [False, "Invalid State"]
    return [True, "success"]


def validate_zip_code(zip_code):
    if not zip_code:
        return [False, "Zip code cannot be empty"]
    if not (zip_code.isdigit() and len(zip_code) == 5):
        return [False, "Invalid Zip Code"]
    return [True, "success"]


def validate_address(address):
    if not bool(address):
        return [False, "Address cannot be empty"]
    return [True, "success"]


def validate_pii_id(pii_id):
    if not pii_id:
        return [False, "ID Number cannot be empty"]
    return [True, "success"]


def validate_pii_type(pii_type):
    if not pii_type:
        return [False, "ID Type cannot be empty"]
    if not pii_type.upper() in [r.value for r in IDType]:
        return [False, "Invalid ID Type"]
    return [True, "success"]


def validate_account_type(account_type):
    if not account_type:
        return [False, "At least one account type is required"]
    if not account_type.upper() in [r.value for r in AccountType]:
        return [False, "Invalid Account Type"]
    return [True, "success"]


def validate_mobile_no(mobile_no):
    if not mobile_no:
        return [False, "Mobile No cannot be empty"]
    if not (mobile_no.isdigit() and 10 <= len(mobile_no) <= 12):
        return [False, "Invalid Mobile No"]
    return [True, "success"]


def validate_dob(dob):
    if not dob:
        return [False, "DOB cannot be empty"]
    try:
        dob_date = datetime.strptime(dob, "%m/%d/%Y").date()
        today = datetime.today().date()
        eighteen_years_ago = today - timedelta(days=365 * 18)
        if dob_date > eighteen_years_ago:
            return [False, "User must be at least 18 years old"]
        return [True, "success"]
    except ValueError:
        return [
            False,
            "Invalid DOB format, please provide DOB in the format MM/DD/YYYY",
        ]
