from flask import Flask
from flask_cors import CORS

from src.routes.repo_bp import repo_bp
from src.routes.auth_bp import auth_bp

def create_app():
    app = Flask(__name__)
    CORS(app, origins=["*"])

    app.register_blueprint(repo_bp)
    app.register_blueprint(auth_bp)

    return app
