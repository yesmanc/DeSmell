from flask import request, g

from src.services.GitService import GitService
from src.services.ProjectService import ProjectService
from src.services.UserService import UserService

class ProjectController:
    def __init__(self):
        self.projectService = ProjectService()
        self.userService = UserService()
        self.gitService = GitService()

    def get_projects(self):
        projects = self.projectService.get_projects(g.user_id)
        return {"message": "ok", "success": True, "projects": projects}, 200

    def clone(self):
        """
        This route clones a repo from Github or Gitlab.
        """
        body = request.get_json()
        folder_name = self.gitService.clone_repository(body['url'])
        project_name = self.gitService.get_project_name(folder_name)
        project_id = self.projectService.create_project(folder_name, project_name, g.user_id)
        dirs = self.gitService.get_directory_structure(folder_name)
        return {"message": "ok", "dirs": dirs, "projectId": project_id, "success": True}, 200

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
