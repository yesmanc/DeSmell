from flask import Blueprint
from src.controllers.RepositoryController import RepositoryController

repositoryController = RepositoryController()

repo_bp = Blueprint('repo_bp', __name__, url_prefix='/repo')

repo_bp.route("/clone-repo", methods=["POST"])(repositoryController.clone)
repo_bp.route("/select-folder", methods=["POST"])(repositoryController.select_folder)
repo_bp.route("/get-infos", methods=['POST'])(repositoryController.get_infos)
repo_bp.route("/get-data", methods=['POST'])(repositoryController.get_data)
