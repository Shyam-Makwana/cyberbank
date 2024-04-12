from flask import Flask, jsonify, request, g
from flask_cors import CORS
from views.auth import auth_bp
from views.customer import customer_bp
from views.transactions import transaction_bp
from uuid import UUID, uuid4
from db.models import User
from db import models, get_session
from dotenv import load_dotenv
from sqlalchemy.exc import SQLAlchemyError
from flask_jwt_extended import JWTManager, get_jwt_identity, verify_jwt_in_request
from path_lists import non_token_paths, common_paths, customer_paths, employee_paths, merchant_paths, admin_paths, manager_paths
import json

load_dotenv()

app = Flask(__name__)
CORS(app)

# Load configurations
app.config.from_object("config.ProductionConfig")

models.create_tables()
jwt = JWTManager(app)

@app.before_request
def before_every_request():
    if request.method == 'OPTIONS':
        return handle_preflight_request()
    if request.path in non_token_paths:
        return 
    else:
        try:
            verify_jwt_in_request()
            identity = get_jwt_identity()
            print(identity)
            session = get_session()
            try:
                current_user = session.query(User).get(UUID(identity))
            except SQLAlchemyError as e:
                return jsonify({'message': 'Database error occurred'}), 500
            except Exception as e:
                return jsonify({'message': 'Something went wrong'}), 500
            if ((identity is None) 
            or (current_user.role == "CUSTOMER" and request.path not in (common_paths+customer_paths))
            or (current_user.role == "EMPLOYEE" and request.path not in (common_paths+employee_paths))
            or (current_user.role == "MERCHANT" and request.path not in (common_paths+merchant_paths))
            or (current_user.role == "ADMIN" and request.path not in (common_paths+admin_paths))
            or (current_user.role == "MANAGER" and request.path not in (common_paths+manager_paths))):
                return jsonify({'message': 'Unauthorized Request'}), 401
            
            g.user_id = identity 
            return
        except Exception as e:
            if "Signature has expired" in str(e):
                return jsonify({'message': 'Session timed out'}), 498
            return jsonify({'message': 'Something went wrong' + str(e)}), 500


@app.after_request
def remove_sensitive_keys(response):
    d = response.get_data()
    r = json.loads(d)
    r["message"] = r["message"].capitalize()
    w = json.dumps(r).encode('utf-8')
    response.set_data(w)
    if "data" not in r:
        return response
    keys_to_delete = ["pii_id", "pii_type", "password_hash", "created_at", "deleted_at", "_sa_instance_state"]
    if isinstance(r["data"], list):
        for item in r["data"]:
            for k in keys_to_delete:
                if k in item:
                    del item[k]
        w = json.dumps(r).encode('utf-8')
        response.set_data(w)
    elif isinstance(r["data"], object):
        for k in keys_to_delete:
            if k in r["data"]:
                del r["data"][k]
        w = json.dumps(r).encode('utf-8')
        response.set_data(w)
    return response

@app.route("/", methods=["GET"])
def index():
    return jsonify({"message": "Hello from the index page!"})

def handle_preflight_request():
    response = jsonify({'message': 'Preflight request handled successfully'})
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    return response, 200

app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(customer_bp, url_prefix="/api/customer")
app.register_blueprint(transaction_bp, url_prefix="/api/transaction")

if __name__ == "__main__":
    app.run(debug=True)