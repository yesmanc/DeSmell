from flask import Blueprint
from src.controllers.ProjectController import ProjectController 

projectController = ProjectController()

project_bp = Blueprint('project_bp', __name__, url_prefix='/project')
project_bp.route("/get-projects", methods=["GET"])(projectController.get_projects)
project_bp.route("/clone-repo", methods=["POST"])(projectController.clone)
project_bp.route("/select-folder", methods=["POST"])(projectController.select_folder)
