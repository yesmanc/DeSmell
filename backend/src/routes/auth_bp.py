from flask import Blueprint
from src.controllers.AuthController import AuthController 

authController = AuthController()

auth_bp = Blueprint('auth_bp', __name__, url_prefix='/api/auth')
auth_bp.route("/login", methods=["POST"])(authController.login)
auth_bp.route("/signup", methods=["POST"])(authController.signup)
