from datetime import datetime, timezone, timedelta
from jwt import decode, encode
from os import getenv
from flask import request

from src.services.UserService import UserService

class AuthController:
    def __init__(self):
        self.SECRET = getenv('SECRET_KEY')
        self.ALGORITHM = 'HS256'
        self.userService = UserService()

    def login(self):
        body = request.get_json()
        username = body['username']
        password = body['password']


        if not self.userService.valid_user(username, password):
            return {"message": "User not authorized", "success": False}, 401
        payload = {
            'username': username,
            'exp': datetime.now(timezone.utc) + timedelta(hours=1)
        }

        token = encode(payload, self.SECRET, self.ALGORITHM)

        return {"message": "User logged!", "success": True, 'token': token}, 200

    def signup(self):
        return {"message": "wait"}, 500

    def __check_token__(self, token):
        try:
            return decode(token, self.SECRET, self.ALGORITHM)
        except Exception as e:
            return False
