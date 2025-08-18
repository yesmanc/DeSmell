from flask import request, g
from functools import wraps
from src.services.UserService import UserService

class AuthMiddleware:
    def __init__(self):
        self.user_service = UserService()

    def __call__(self, func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            token = request.headers.get("Authorization")
            if not token:
                return {"message": "Token not provided", "success": False}, 401

            token = token.split(" ")[1]  # Remove "Bearer" prefix
            payload = self.user_service.decode_token(token)
            if not payload:
                return {"message": "Invalid or expired token", "success": False}, 401
            print(f"Decoded payload: {payload}")
            g.user_id = payload['user_id']
            return func(*args, **kwargs)
        return wrapper
