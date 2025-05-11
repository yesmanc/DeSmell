from flask import request

from src.services.ProjectService import ProjectService
from src.services.UserService import UserService
from src.services.MetricService import MetricService

class MetricController:
    def __init__(self):
        self.userService = UserService()
        self.metricsService = MetricService()
        self.projectService = ProjectService()

    def get_infos(self):
        token = request.headers.get("Authorization")
        if not token:
            return {"message": "Token not provided", "success": False}, 401

        token = token.split(" ")[1]  # Remove "Bearer" prefix
        payload = self.userService.decode_token(token)

        if payload:
            return {'project-name': "projeto", 'message': 'ok'}, 200
        else:
            return {"message": "could not validate user", "success": False}, 401

    def get_data(self):
        token = request.headers.get("Authorization")
        if not token:
            return {"message": "Token not provided", "success": False}, 401

        token = token.split(" ")[1]  # Remove "Bearer" prefix
        payload = self.userService.decode_token(token)

        body = request.get_json()

        if payload:
            project_id = body['projectId']
            print(f"I will run in this project: {project_id}")
            self.metricsService.set_project(project_id)

            is_project_active = self.projectService.is_project_active(project_id)
            if not is_project_active:
                result = self.metricsService.run_linter()
                if not result:
                    return {"message": "could not run linter", "success": False}, 500
                self.projectService.set_project_as_active(project_id)

            code_smells = self.metricsService.calculate_most_common_antipatterns()
            modules = self.metricsService.calculate_most_problematic_modules()
            raw_metrics = self.metricsService.get_raw_metrics()
            return {'code_smells': code_smells, 'modules': modules, 'raw': raw_metrics, 'message': 'ok'}, 200
        else:
            return {"message": "could not validate user", "success": False}, 401

