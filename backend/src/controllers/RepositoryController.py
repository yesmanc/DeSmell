from flask import request
import src.services.utils as utils
import src.services.auth as auth
import src.services.metrics as metrics

from src.services.GitService import GitService
from src.services.UserService import UserService
from src.services.ProjectService import ProjectService

class RepositoryController:
    def __init__(self):
        self.gitService = GitService()
        self.userService = UserService()
        self.projectService = ProjectService()

    def clone(self):
        """
        This route clones a repo from Github or Gitlab.
        """
        body = request.get_json()
        folder_name = self.gitService.clone_repository(body['url'])
        payload = self.userService.decode_token(body['token'])
        if payload:
            project_id = self.projectService.create_project(folder_name, payload['user_id'])
            dirs = utils.get_directory_structure()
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
        self.projectService.select_project_folder(folder, project_id)

        return {'message': 'ok'}, 200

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
