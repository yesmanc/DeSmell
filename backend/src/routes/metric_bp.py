from flask import Blueprint
from src.controllers.MetricController import MetricController
from src.middlewares.AuthMiddleware import AuthMiddleware
from src.middlewares.CanAccessProject import CanAccessProject

metricController = MetricController()
token_required = AuthMiddleware()
can_access_project = CanAccessProject()

metric_bp = Blueprint('metrics_bp', __name__, url_prefix='/api/metric')

@metric_bp.route("/get-infos/<project_id>", methods=['GET'])
@token_required
@can_access_project
def get_infos(project_id):
    return metricController.get_infos(project_id)

@metric_bp.route("/get-data/<project_id>", methods=['GET'])
@token_required
@can_access_project
def get_data(project_id):
    return metricController.get_data(project_id)

@metric_bp.route("/get-ocurrences-by-code-smell/<project_id>/<code_smell>", methods=['GET'])
@token_required
@can_access_project
def get_ocurrences_by_code_smell(project_id, code_smell):
    return metricController.get_ocurrences_by_code_smell(project_id, code_smell)

@metric_bp.route("/get-ocurrences-by-module/<project_id>/<path:module>", methods=['GET'])
@token_required
@can_access_project
def get_ocurrences_by_module(project_id, module):
    return metricController.get_ocurrences_by_module(project_id, module)

@metric_bp.route("/run-jscpd-analysis/<project_id>", methods=['POST'])
@token_required
@can_access_project
def run_jscpd_analysis(project_id):
    return metricController.run_jscpd_analysis(project_id)

@metric_bp.route("/get-jscpd-summary/<project_id>", methods=['GET'])
@token_required
@can_access_project
def get_jscpd_summary(project_id):
    return metricController.get_jscpd_summary(project_id)

@metric_bp.route("/get-jscpd-duplications/<project_id>", methods=['GET'])
@token_required
@can_access_project
def get_jscpd_duplications(project_id):
    return metricController.get_jscpd_duplications(project_id)

@metric_bp.route("/get-most-duplicated-files/<project_id>", methods=['GET'])
@token_required
@can_access_project
def get_most_duplicated_files(project_id):
    return metricController.get_most_duplicated_files(project_id)