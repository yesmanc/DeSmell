from flask import Blueprint
from src.controllers.ProjectController import ProjectController 

projectController = ProjectController()

project_bp = Blueprint('project_bp', __name__, url_prefix='/project')
project_bp.route("/get-projects", methods=["POST"])(projectController.get_projects)

