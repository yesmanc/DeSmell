from flask import request

from src.middlewares.AuthMiddleware import AuthMiddleware

from src.services.ProjectService import ProjectService
from src.services.UserService import UserService
from src.services.MetricService import MetricService

auth_middleware = AuthMiddleware()

class MetricController:
    def __init__(self):
        self.userService = UserService()
        self.metricsService = MetricService()
        self.projectService = ProjectService()

    @auth_middleware
    def get_infos(self, id, payload):
        result = self.projectService.get_project_by_id(id)
        if not result:
            return {"message": "could not find project", "success": False}, 500

        return {'project-name': result['name'], 'message': 'ok'}, 200

    @auth_middleware
    def get_data(self, id, payload):
        project_id = id 
        print(f"I will run in this project: {project_id}")

        result = self.projectService.get_project_by_id(project_id)
        if not result:
            return {"message": "could not find project", "success": False}, 500

        self.metricsService.set_project(project_id, result['path'], result['target_folder'])

        is_project_active = self.projectService.is_project_active(project_id)
        if not is_project_active:
            result = self.metricsService.run_linter()
            if not result:
                return {"message": "could not run linter", "success": False}, 500
            self.projectService.set_project_as_active(project_id)

        code_smells = self.metricsService.calculate_most_common_antipatterns()
        modules = self.metricsService.calculate_most_problematic_modules()
        raw_metrics = self.metricsService.get_size_metrics()
        treemap_data = self.metricsService.get_treemap_data()
        return {
            'code_smells': code_smells, 
            'modules': modules,
            'raw': raw_metrics,
            'treemap': treemap_data,
            'message': 'ok'
        }, 200
