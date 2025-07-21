from flask import Blueprint
from src.controllers.ProjectController import ProjectController 
from src.middlewares.AuthMiddleware import AuthMiddleware

token_required = AuthMiddleware()
projectController = ProjectController()

project_bp = Blueprint('project_bp', __name__, url_prefix='/project')

@project_bp.route("/get-projects", methods=["GET"])
@token_required
def get_projects():
    return projectController.get_projects()

@project_bp.route("/clone-repo", methods=["POST"])
@token_required
def clone_repo():
    return projectController.clone()

@project_bp.route("/select-folder", methods=["POST"])
@token_required
def select_folder():
    return projectController.select_folder()