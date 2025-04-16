import os
from pymongo import MongoClient
from bson.objectid import ObjectId

class ProjectService:
    def __init__(self):
        self.MONGO_URL = os.getenv('MONGO_URL')
        self.MONGO_DB = os.getenv('MONGO_DB')

    def get_projects(self, payload):
        client = MongoClient(self.MONGO_URL)
        collection = client[self.MONGO_DB]['projects']

        print('payload ', payload)

        cursor = collection.find({
            'user_id': payload['user_id'],
        })


        projects = []

        for doc in cursor:
            projects.append({
                "name": doc["name"]
            })

        return projects

    def create_project(self, folder_name, user_id):
        client = MongoClient(self.MONGO_URL)
        collection = client[self.MONGO_DB]['projects']

        result = collection.insert_one({
            'path': folder_name,
            'user_id': user_id
        })

        return str(result.inserted_id)

    def select_project_folder(self, target_folder, project_id):
        client = MongoClient(self.MONGO_URL)
        collection = client[self.MONGO_DB]['projects']

        collection.update_one(
            {'_id': ObjectId(project_id)},
            {'$set': {
                'target_folder': target_folder
            }}
        )
