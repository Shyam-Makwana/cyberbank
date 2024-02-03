from flask import Blueprint, request, jsonify

user_bp = Blueprint('user', __name__)

@user_bp.route('/add_id', methods=['POST'])
def add_id():
    user_id = request.json.get('user_id')
    if not user_id or not isinstance(user_id, int):
        return jsonify({"error": "Invalid or missing user_id"}), 400
    return jsonify({"user_id": user_id, "message": "User ID received successfully."}), 201
