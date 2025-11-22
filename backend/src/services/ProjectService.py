import os
from pymongo import MongoClient
from bson.objectid import ObjectId

class ProjectService:
    def __init__(self):
        self.MONGO_URL = os.getenv('MONGO_URL')
        self.MONGO_DB = os.getenv('MONGO_DB')
        self.collection = self._get_mongo_collection('projects')

    def _get_mongo_collection(self, collection_name):
        if not (self.MONGO_URL and self.MONGO_DB):
            raise Exception("Could not load env variables")
        client = MongoClient(self.MONGO_URL)
        return client[self.MONGO_DB][collection_name]

    def get_projects(self, user_id):
        cursor = self.collection.find({
            'user_id': user_id,
        })

        projects = []

        for doc in cursor:
            print('doc', doc)
            projects.append({
                "id": str(doc['_id']),
                "name": doc['name'],
                "path": doc['path'],
                "description": doc.get('description', '')
            })

        return projects

    def count_user_projects(self, user_id):
        """
        Count the number of projects for a specific user.
        
        Args:
            user_id (str): The ID of the user
            
        Returns:
            int: The number of projects owned by the user
        """
        try:
            count = self.collection.count_documents({'user_id': user_id})
            return count
        except Exception as e:
            print(f'Error counting projects: {type(e).__name__} - {e}')
            return 0

    def get_project_by_id(self, project_id):
        try:
            result = self.collection.find_one(
                {'_id': ObjectId(project_id)},
            {'path': 1, 'name': 1, 'quality_constants': 1, 'quality_thresholds': 1, 'repository_url': 1}
            )
            
            if result:
                # Convert MongoDB document to fully serializable dictionary
                serializable_result = {}
                for key, value in result.items():
                    if key == '_id':
                        serializable_result[key] = str(value)
                    else:
                        serializable_result[key] = value
                return serializable_result
            return result
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return None

    def create_project(self, folder_name, project_name, user_id, quality_constants=None, quality_thresholds=None, description="", repository_url=None):
        """
        Create a new project with quality metric constants and thresholds.
        
        Args:
            folder_name (str): The folder name for the project
            project_name (str): The name of the project
            user_id (str): The ID of the user who owns the project
            quality_constants (dict, optional): Constants for quality metrics calculation
            quality_thresholds (dict, optional): Thresholds for quality metric color coding
            description (str, optional): Project description (extracted from README)
            repository_url (str, optional): The repository URL (GitHub/GitLab)
            
        Returns:
            str: The ID of the newly created project
        """
        # Default quality metric constants if not provided
        if quality_constants is None:
            quality_constants = {
                'issues_weight': 0.6,
                'class_size_weight': 0.25,
                'function_size_weight': 0.15,
                'issues_factor': 0.01,
                'class_size_factor': 0.005,
                'function_size_factor': 0.003
            }

        # Default quality thresholds if not provided
        if quality_thresholds is None:
            quality_thresholds = {
                'quality_score': {
                    'good': 75,     # > 75% is good
                    'medium': 50    # 50-75% is medium, <50% is poor
                },
                'duplicated_code': {
                    'good': 5,      # < 5% is good
                    'medium': 15    # 5-15% is medium, >15% is poor
                },
                'avg_lines_per_function': {
                    'good': 20,     # < 20 lines is good
                    'medium': 40    # 20-40 lines is medium, >40 is poor
                },
                'avg_lines_per_class': {
                    'good': 100,    # < 100 lines is good
                    'medium': 200   # 100-200 lines is medium, >200 is poor
                },
                'treemap_density': {
                    'good': 0.02,   # < 2% code smell density is good (green)
                    'medium': 0.05  # 2-5% code smell density is medium (yellow), >5% is poor (red)
                },
                'treemap_total_smells': {
                    'good': 5,      # < 5 total code smells is good (green)
                    'medium': 15    # 5-15 total code smells is medium (yellow), >15 is poor (red)
                }
            }
            
        result = self.collection.insert_one({
            'path': folder_name,
            'name': project_name,
            'user_id': user_id,
            'active': False,
            'description': description,
            'repository_url': repository_url,
            'quality_constants': quality_constants,
            'quality_thresholds': quality_thresholds
        })

        return str(result.inserted_id)



    def set_project_as_active(self, project_id):
        try:
            result = self.collection.update_one(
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
        try:
            result = self.collection.find_one(
                {'_id': ObjectId(project_id)},
                {'active': 1}
            )
            return result['active'] if result else False
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return False

    def is_project_owned_by_user(self, project_id, user_id):
        try:
            result = self.collection.find_one(
                {'_id': ObjectId(project_id), 'user_id': user_id}
            )
            return result is not None
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return False

    def update_quality_constants(self, project_id, quality_constants):
        """
        Update the quality metric constants for a specific project.
        
        Args:
            project_id (str): The ID of the project to update
            quality_constants (dict): New constants for quality metrics calculation
            
        Returns:
            bool: True if the update was successful, False otherwise
        """
        try:
            result = self.collection.update_one(
                {'_id': ObjectId(project_id)},
                {'$set': {
                    'quality_constants': quality_constants
                }}
            )
            return result.matched_count > 0  # Changed from modified_count to matched_count
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return False

    def update_quality_thresholds(self, project_id, quality_thresholds):
        """
        Update the quality metric thresholds for a specific project.
        
        Args:
            project_id (str): The ID of the project to update
            quality_thresholds (dict): New thresholds for quality metrics color coding
            
        Returns:
            bool: True if the update was successful, False otherwise
        """
        try:
            result = self.collection.update_one(
                {'_id': ObjectId(project_id)},
                {'$set': {
                    'quality_thresholds': quality_thresholds
                }}
            )
            return result.matched_count > 0  # Changed from modified_count to matched_count
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return False
    
    def delete_project(self, project_id, user_id):
        """
        Delete a project if it belongs to the user.
        
        Args:
            project_id (str): The project ID to delete
            user_id (str): The user ID who owns the project
            
        Returns:
            dict: The project data before deletion (including path for cleanup)
            None: If project not found or not owned by user
        """
        try:
            # First get the project data before deletion (for cleanup purposes)
            project = self.collection.find_one(
                {'_id': ObjectId(project_id), 'user_id': user_id}
            )
            
            if not project:
                return None
            
            # Delete the project
            result = self.collection.delete_one(
                {'_id': ObjectId(project_id), 'user_id': user_id}
            )
            
            if result.deleted_count > 0:
                return project
            else:
                return None
                
        except Exception as e:
            print(f'Error type: {type(e).__name__}')
            print(f'Error: {e}')
            return None