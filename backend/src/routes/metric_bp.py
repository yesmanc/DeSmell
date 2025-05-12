from flask import Blueprint
from src.controllers.MetricController import MetricController

metricController = MetricController()

metric_bp = Blueprint('metrics_bp', __name__, url_prefix='/metric')
metric_bp.route("/get-infos/<id>", methods=['GET'])(metricController.get_infos)
metric_bp.route("/get-data/<id>", methods=['GET'])(metricController.get_data)
