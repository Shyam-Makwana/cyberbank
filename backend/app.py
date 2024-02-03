from flask import Flask, jsonify
from views.home import home_bp
from views.user import user_bp

from dotenv import load_dotenv
load_dotenv()

app = Flask(__name__)

# Load configurations
app.config.from_object('config.ProductionConfig')

@app.route('/', methods=['GET'])
def index():
    return jsonify({"message": "Hello from the index page!"})

# Register Blueprints
app.register_blueprint(home_bp, url_prefix='/api/home')
app.register_blueprint(user_bp, url_prefix='/api/user')

if __name__ == '__main__':
    app.run(debug=True)
