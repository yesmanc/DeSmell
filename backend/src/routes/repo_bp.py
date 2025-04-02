from flask import Blueprint, request
from src.controllers.RepositoryController import get_data, get_infos, select_folder, clone

repo_bp = Blueprint('repo_bp', __name__, url_prefix='/repo')

repo_bp.route("/clone-repo", methods=["POST"])(clone)
repo_bp.route("/select-folder", methods=["POST"])(select_folder)
repo_bp.route("/get-infos", methods=['POST'])(get_infos)
repo_bp.route("/get-data", methods=['POST'])(get_data)
