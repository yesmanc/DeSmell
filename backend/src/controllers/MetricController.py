from flask import request

from src.services.UserService import UserService
from src.services.MetricService import MetricService

class MetricController:
    def __init__(self):
        self.userService = UserService()

    def get_infos(self):
        body = request.get_json()
        user_token = body['token']
        payload = auth.get_payload(user_token)
        return {'project-name': payload['repo-name'], 'message': 'ok'}, 200

    def get_data(self):
        body = request.get_json()
        user_token = body['token']

        payload = auth.get_payload(user_token)
        folder_name = payload['folder']

        print(f"I will run in folder {folder_name}")
        metrics.run_linter(folder_name)
        code_smells = metrics.calculate_most_common_antipatterns()
        modules = metrics.calculate_most_problematic_modules()
        raw_metrics = metrics.get_raw_metrics(folder_name)
        return {'code_smells': code_smells, 'modules': modules, 'raw': raw_metrics, 'message': 'ok'}, 200
