from flask import request
from src.services.ProjectService import ProjectService
from src.services.UserService import UserService

class ProjectController:
    def __init__(self):
        self.projectService = ProjectService()
        self.userService = UserService()

    def get_projects(self):
        body = request.get_json()
        token = body['token']
        payload = self.userService.decode_token(token)
        projects = self.projectService.get_projects(payload)
        return {"message": "ok", "success": True, "projects": projects}, 200
