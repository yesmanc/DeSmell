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
            print('doc', doc)
            projects.append({
                "name": str(doc['_id']),
                "path": doc['path']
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

        print('project_id', project_id)

        try:
            result = collection.update_one(
                {'_id': ObjectId(project_id)},
                {'$set': {
                    'target_folder': target_folder
                }}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return False

    def set_project_as_active(self, project_id):
        client = MongoClient(self.MONGO_URL)
        collection = client[self.MONGO_DB]['projects']

        try:
            result = collection.update_one(
                {'_id': ObjectId(project_id)},
                {'$set': {
                    'active': True
                }}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return False

    def is_project_active(self, project_id):
        client = MongoClient(self.MONGO_URL)
        collection = client[self.MONGO_DB]['projects']

        try:
            result = collection.find_one(
                {'_id': ObjectId(project_id)},
                {'active': 1}
            )
            return result['active'] if result else False
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return False
