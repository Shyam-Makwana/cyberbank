from flask import Flask, jsonify
from flask_cors import CORS

from views.login import login_bp
from views.home import home_bp
from views.user import user_bp
from views.customer.account_summary import account_summary
from views.customer.account_access import account_access

from dotenv import load_dotenv
load_dotenv()

app = Flask(__name__)
CORS(app)

# Load configurations
app.config.from_object('config.ProductionConfig')

@app.route('/', methods=['GET'])
def index():
    return jsonify({"message": "Hello from the index page!"})

# Register Blueprints
app.register_blueprint(login_bp, url_prefix='/api/auth')
app.register_blueprint(home_bp, url_prefix='/api/home')
app.register_blueprint(user_bp, url_prefix='/api/user')
app.register_blueprint(account_summary, url_prefix='/api/customer')
app.register_blueprint(account_access, url_prefix='/api/customer')

if __name__ == '__main__':
    app.run(debug=True)
