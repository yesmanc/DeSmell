from flask import request
from src.services.UserService import UserService

class AuthController:
    def __init__(self):
        self.userService = UserService()

    def login(self):
        body = request.get_json()
        username = body['username']
        password = body['password']

        print(f"Trying to login user {username} with password {password}")

        if not self.userService.valid_user(username, password):
            return {"message": "User not authorized", "success": False}, 401

        token = self.userService.create_token(username, password)

        return {"message": "User logged!", "success": True, 'token': token}, 200

    def signup(self):
        return {"message": "wait"}, 500
