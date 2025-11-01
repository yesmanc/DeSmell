from flask import Blueprint
from src.controllers.ProjectController import ProjectController 
from src.middlewares.AuthMiddleware import AuthMiddleware
from flask import request

token_required = AuthMiddleware()
projectController = ProjectController()

project_bp = Blueprint('project_bp', __name__, url_prefix='/api/project')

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

@project_bp.route("/<project_id>/file", methods=["GET"])
@token_required
def get_file_content(project_id):
    file_path = request.args.get('path')
    if not file_path:
        return {"message": "Missing 'path' query parameter", "success": False}, 400
    
    return projectController.get_file_content(project_id, file_path)

@project_bp.route("/<project_id>", methods=["DELETE"])
@token_required
def delete_project(project_id):
    return projectController.delete_project(project_id)

@project_bp.route("/<project_id>/quality-constants", methods=["GET"])
@token_required
def get_quality_constants(project_id):
    return projectController.get_quality_constants(project_id)

@project_bp.route("/<project_id>/quality-constants", methods=["PUT"])
@token_required
def update_quality_constants(project_id):
    return projectController.update_quality_constants(project_id)

@project_bp.route("/<project_id>/quality-thresholds", methods=["GET"])
@token_required
def get_quality_thresholds(project_id):
    return projectController.get_quality_thresholds(project_id)

@project_bp.route("/<project_id>/quality-thresholds", methods=["PUT"])
@token_required
def update_quality_thresholds(project_id):
    return projectController.update_quality_thresholds(project_id)