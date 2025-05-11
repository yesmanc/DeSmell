import sys
from io import StringIO
from pylint.lint import Run
from pylint.reporters.json_reporter import JSON2Reporter
import ast
import json
import os
from pymongo import MongoClient
from bson.objectid import ObjectId

class MetricService:
    def __init__(self):
        self.CLONE_DIRECTORY = "clone-repos"
        self.MONGO_URL = os.getenv('MONGO_URL')
        self.MONGO_DB = os.getenv('MONGO_DB')
        self.MONGO_COLLECTION = 'metrics'
        self.project_id = None
        self.project_path = None
        self.target_folder = None

    def set_project(self, project_id):
        self.project_id = project_id
        # get the project folder from the database
        client = MongoClient(self.MONGO_URL) 
        collection = client[self.MONGO_DB]['projects']
        project = collection.find_one({'_id': ObjectId(project_id)})
        if project:
            self.project_path = project.get('path')
            self.target_folder = project.get('target_folder')
            print(f"Project path: {self.project_path}")
            print(f"Target folder: {self.target_folder}")
        else:
            raise Exception("Project not found")

    def run_linter(self):
        try:
            output_stream = StringIO()
            old_sysout = sys.stdout
            sys.stdout = output_stream

            reporter = JSON2Reporter()
            pylint_args = [
                '--rcfile=./src/services/pylintrc',
                '--enable-all-extensions', 
                '--output-format=json',
                f"./{self.CLONE_DIRECTORY}/{self.project_path}/{self.target_folder}",
            ]
            Run(pylint_args, reporter=reporter, exit=False)

            sys.stdout = old_sysout

            json_output = output_stream.getvalue()
            json_output = json.loads(json_output)

            # add project id to the json output
            for item in json_output:
                item['project_id'] = self.project_id

            self.save_metrics(json_output, self.MONGO_COLLECTION)

            print('Pylint run was successful')
            return True

        except Exception as e:
            print(f'Error running pylint: {e}')
            return False

    def save_metrics(self, document, collection_name):
        if not (self.MONGO_URL and self.MONGO_DB):
            raise Exception("Could not load env variables")

        client = MongoClient(self.MONGO_URL)
        collection = client[self.MONGO_DB][collection_name]
        collection.insert_many(document)

    def calculate_most_common_antipatterns(self, n=5):
        if not (self.MONGO_URL and self.MONGO_DB and self.MONGO_COLLECTION):
            raise Exception("Could not load env variables")

        client = MongoClient(self.MONGO_URL)
        collection = client[self.MONGO_DB][self.MONGO_COLLECTION]

        pipeline = [
            {"$match": {
                "project_id": self.project_id,
            }},
            {"$group": {
                "_id": {
                    "symbol": "$symbol"
                },
                "count": {
                    "$sum": 1 
                }
            }},
            {"$sort": {
                "count": -1
            }},
            {"$limit": n},
            {"$project": {
                "_id": 0,
                "name": "$_id.symbol",
                "count": "$count"
            }}
        ]

        cursor = collection.aggregate(pipeline)

        return list(cursor)

    def calculate_most_problematic_modules(self, n=5):
        if not (self.MONGO_URL and self.MONGO_DB and self.MONGO_COLLECTION):
            raise Exception("Could not load env variables")

        client = MongoClient(self.MONGO_URL)
        collection = client[self.MONGO_DB][self.MONGO_COLLECTION]

        pipeline = [
            {"$match": {
                "project_id": self.project_id,
            }},
            {"$group": {
                "_id": {
                    "path": "$path"
                },
                "count": {
                    "$sum": 1 
                }
            }},
            {"$sort": {
                "count": -1
            }},
            {"$limit": n},
            {"$project": {
                "_id": 0,
                "module": "$_id.path",
                "count": "$count"
            }}
        ]

        cursor = collection.aggregate(pipeline)
        return list(cursor)

    def get_raw_metrics(self):
        total_lines = 0
        total_classes = 0
        total_functions = 0

        if not (self.CLONE_DIRECTORY and self.project_path and self.target_folder):
            raise Exception("Could not load env variables")

        queue = [os.path.join(self.CLONE_DIRECTORY, self.project_path, self.target_folder)]
        while queue:
            current_path = queue.pop(0)
            if current_path.endswith('.py'):
                l, c, f = self.count_module_items(current_path)
                total_lines += l
                total_classes += c
                total_functions += f

            if os.path.isdir(current_path):
                for subpath in os.listdir(current_path):
                    queue.append(os.path.join(current_path, subpath))

        return [total_lines, total_classes, total_functions]

    def count_module_items(self, filepath: str):
        print(filepath)
        with open(filepath, 'r', encoding='utf-8-sig') as f:
            source = f.read()

        num_lines = len(source.splitlines())

        tree = ast.parse(source, filename=filepath)

        class_count = 0
        function_count = 0

        for node in ast.walk(tree):
            if isinstance(node, ast.ClassDef):
                class_count += 1
            elif isinstance(node, ast.FunctionDef):
                function_count += 1

        self.save_metrics([{
            "path": filepath,
            "num_lines": num_lines,
            "num_classes": class_count,
            "num_functions": function_count,
            "project_id": self.project_id
        }], 'raw_metrics')

        return num_lines, class_count, function_count

