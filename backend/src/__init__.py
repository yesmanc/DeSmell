from flask import Flask
from flask_cors import CORS

from src.routes.metric_bp import metric_bp
from src.routes.auth_bp import auth_bp
from src.routes.project_bp import project_bp

def create_app():
    app = Flask(__name__)
    CORS(app, origins=["*"])

    app.register_blueprint(metric_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(project_bp)

    return app
