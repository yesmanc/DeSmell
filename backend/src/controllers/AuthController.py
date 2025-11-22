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
            return {"message": "Username or password is incorrect", "success": False}, 401

        token = self.userService.create_token(username, password)

        return {"message": "User logged!", "success": True, 'token': token}, 200

    def signup(self):
        try:
            body = request.get_json()
            username = body.get('username')
            password = body.get('password')
            email = body.get('email')  # Optional email field
            
            # Validate required fields
            if not username or not password:
                return {"message": "Username and password are required", "success": False}, 400
                
            # Create the user
            success, message = self.userService.create_user(username, password, email)
            
            if success:
                # Generate token for automatic login
                token = self.userService.create_token(username, password)
                return {
                    "message": message,
                    "success": True,
                    "token": token
                }, 201
            else:
                return {"message": message, "success": False}, 400
                
        except Exception as e:
            print(f"Error in signup: {str(e)}")
            return {"message": "An error occurred during signup", "success": False}, 500
