from flask import g
from functools import wraps
from src.services.ProjectService import ProjectService

class CanAccessProject:
    def __init__(self):
        self.project_service = ProjectService()

    def __call__(self, func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            user_id = g.user_id

            print(f"Logging...")
            print(f"User ID: {user_id}")
            print(f"Project ID: {kwargs.get('project_id')}")

            project_id = kwargs.get('project_id')
            if not project_id:
                return {"message": "Project ID not provided", "success": False}, 400

            if not self.project_service.is_project_owned_by_user(project_id, user_id):
                return {"message": "User does not have access to this project", "success": False}, 403

            return func(*args, **kwargs)
        return wrapper