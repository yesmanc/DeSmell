from datetime import datetime, timezone, timedelta
from jwt import decode, encode
import os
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
            doc = self.collection.find_one({
                'name': username,
                'password': password
            })

            if doc:
                print(doc)
                return True
            else:
                print('User not found')
                return False
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return False

    def create_token(self, username, password):
        try:
            doc = self.collection.find_one({
                'name': username,
                'password': password
            })

            if not doc:
                return

            payload = {
                'user_id': str(doc['_id']),
                'username': username,
                'exp': datetime.now(timezone.utc) + timedelta(hours=1)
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
