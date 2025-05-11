from flask import request

from src.services.GitService import GitService
from src.services.MetricService import MetricService
from src.services.UserService import UserService
from src.services.ProjectService import ProjectService

class RepositoryController:
    def __init__(self):
        self.gitService = GitService()
        self.userService = UserService()
        self.projectService = ProjectService()
        self.metricsService = MetricService()

    def clone(self):
        """
        This route clones a repo from Github or Gitlab.
        """
        token = request.headers.get("Authorization")
        if not token:
            return {"message": "Token not provided", "success": False}, 401
        token = token.split(" ")[1]  # Remove "Bearer" prefix
        payload = self.userService.decode_token(token)

        if payload:
            body = request.get_json()
            folder_name = self.gitService.clone_repository(body['url'])
            project_id = self.projectService.create_project(folder_name, payload['user_id'])
            dirs = self.gitService.get_directory_structure(folder_name)
            return {"message": "ok", "dirs": dirs, "projectId": project_id, "success": True}, 200
        else:
            return {"message": "could not validate user", "success": False}, 401

    def select_folder(self):
        """
        This route selects a folder to be used for the project.
        """
        body = request.get_json()
        folder = body['folder']
        project_id = body['projectId']
        result = self.projectService.select_project_folder(folder, project_id)

        if not result:
            return {"message": "could not select folder", "success": False}, 500

        return {'message': 'ok'}, 200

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

