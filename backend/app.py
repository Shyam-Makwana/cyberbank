from flask import Flask, jsonify, request, g
from flask_cors import CORS
from views.auth import auth_bp
from views.customer import customer_bp
from views.transactions import transaction_bp
from db import models
from dotenv import load_dotenv
from flask_jwt_extended import JWTManager, get_jwt_identity, verify_jwt_in_request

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
    if request.path in ['/', '/api/auth/login', '/api/auth/signup']:
        return 
    else:
        verify_jwt_in_request()
        identity = get_jwt_identity()
        if identity is None:
            return jsonify({'message': 'Unauthorized Request'}), 404
        else:
            g.user_id = identity 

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