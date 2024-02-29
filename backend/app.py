from flask import Flask, jsonify
from flask_cors import CORS
from views.auth import auth_bp
from views.customer import customer_bp
from views.transactions import transaction_bp
from db import models
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

# Load configurations
app.config.from_object("config.ProductionConfig")

models.create_tables()

@app.route("/", methods=["GET"])
def index():
    return jsonify({"message": "Hello from the index page!"})


app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(customer_bp, url_prefix="/api/customer")
app.register_blueprint(transaction_bp, url_prefix="/api/transaction")

print("app end points", app.url_map)

if __name__ == "__main__":
    app.run(debug=True)
