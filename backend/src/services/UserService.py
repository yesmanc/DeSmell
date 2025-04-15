import os
from pymongo import MongoClient

class UserService:
    def __init__(self):
        self.MONGO_URL = os.getenv('MONGO_URL')
        self.MONGO_DB = os.getenv('MONGO_DB')

    def valid_user(self, username, password):
        client = MongoClient(self.MONGO_URL)
        collection = client[self.MONGO_DB]['users']

        doc = collection.find_one({
            'name': username,
            'password': password
        })

        if doc:
            print(doc)
            return True

        return False
