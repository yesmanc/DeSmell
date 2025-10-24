from datetime import datetime, timezone, timedelta
from jwt import decode, encode
import os
import bcrypt
from pymongo import MongoClient

class UserService:
    def __init__(self):
        self.SECRET = os.getenv('SECRET_KEY')
        self.ALGORITHM = 'HS256'
        self.MONGO_URL = os.getenv('MONGO_URL')
        self.MONGO_DB = os.getenv('MONGO_DB')
        self.collection = self._get_mongo_collection('users')

    def _get_mongo_collection(self, collection_name):
        if not (self.MONGO_URL and self.MONGO_DB):
            raise Exception("Could not load env variables")
        client = MongoClient(self.MONGO_URL)
        return client[self.MONGO_DB][collection_name]

    def valid_user(self, username, password):
        try:
            # Find user by username only
            doc = self.collection.find_one({
                'name': username
            })

            if doc:
                # Check if password matches the stored hash
                stored_password = doc.get('password')
                
                # Handle transition from plain text to hashed passwords
                if stored_password.startswith('$2b$'):  # Check if it's a bcrypt hash
                    # Verify password with bcrypt
                    is_valid = bcrypt.checkpw(password.encode('utf-8'), stored_password.encode('utf-8'))
                else:
                    # Legacy plain text comparison (should eventually be phased out)
                    is_valid = (stored_password == password)
                    
                if is_valid:
                    print("Password verified")
                    return True
                else:
                    print("Invalid password")
                    return False
            else:
                print('User not found')
                return False
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return False

    def create_token(self, username, password):
        try:
            # First verify the user credentials
            if not self.valid_user(username, password):
                return None
                
            # Get the user document
            doc = self.collection.find_one({'name': username})
            
            if not doc:
                return None

            payload = {
                'user_id': str(doc['_id']),
                'username': username,
                'exp': datetime.now(timezone.utc) + timedelta(hours=10)
            }

            token = encode(payload, self.SECRET, self.ALGORITHM)
            return token
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return None

    def decode_token(self, token):
        try:
            payload = decode(token, self.SECRET, self.ALGORITHM)
            return payload
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return None
            
    def create_user(self, username, password, email=None):
        try:
            # Check if user already exists
            existing_user = self.collection.find_one({'name': username})
            if existing_user:
                return False, "Username already exists"
                
            # Hash the password with bcrypt (using 12 rounds of work factor)
            hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(12)).decode('utf-8')
                
            # Create new user document
            new_user = {
                'name': username,
                'password': hashed_password,
                'created_at': datetime.now(timezone.utc)
            }
            
            if email:
                new_user['email'] = email
                
            # Insert user into database
            result = self.collection.insert_one(new_user)
            
            if result.inserted_id:
                return True, "User created successfully"
            else:
                return False, "Failed to create user"
                
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return False, f"Error creating user: {str(e)}"
