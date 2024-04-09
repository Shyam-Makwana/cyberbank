import re
import datetime
from enum import Enum

class Role(Enum):
    CUSTOMER = "CUSTOMER"
    EMPLOYEE = "EMPLOYEE"
    MERCHANT = "MERCHANT"
    ADMIN = "ADMIN"
    MANAGER = "MANAGER"

def validate_email(email):
    if not email:
        return [False, "Email cannot be empty"]
    email_regex = r'^[\w\.-]+@[\w\.-]+\.\w+$'
    if re.match(email_regex, email):
        return [True, "success"]
    else:
        return [False, "Invalid email id"]

def validate_password(password):
    if not password:
        return [False, "Password cannot be empty"]
    password_regex = r'^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{10,}$'
    if re.match(password_regex, password):
        return [True, "success"]
    else:
        return [False, "Password must be  contain atlease one of each"]

def validate_name(name):
    # Name should not be empty and should contain only alphabets
    return name and name.isalpha()

def validate_role(role):
    # Check if the role is one of the defined roles
    return role in [r.value for r in Role]

def validate_city(city):
    # City should not be empty and should contain only alphabets
    return city and city.isalpha()

def validate_state(state):
    # State should not be empty and should contain only alphabets
    return state and state.isalpha()

def validate_zip_code(zip_code):
    # Zip code should be a 5-digit number
    return zip_code and zip_code.isdigit() and len(zip_code) == 5

def validate_address(address):
    # Address should not be empty
    return bool(address)

def validate_pii_id(pii_id):
    # PII ID validation logic goes here (if any)
    return True

def validate_pii_type(pii_type):
    # PII Type validation logic goes here (if any)
    return True

def validate_mobile_no(mobile_no):
    # Mobile number should be a 10 to 12-digit number
    return mobile_no and mobile_no.isdigit() and 10 <= len(mobile_no) <= 12

def validate_dob(dob):
    # Date of Birth should be a valid date in the past
    try:
        dob = datetime.datetime.strptime(dob, "%Y-%m-%d")
        return dob.date() <= datetime.date.today()
    except ValueError:
        return False
