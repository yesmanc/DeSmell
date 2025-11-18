import sys
import os
import ast
import json
import subprocess
import tempfile
from io import StringIO
from pylint.lint import Run
from pylint.reporters.json_reporter import JSON2Reporter
from pymongo import MongoClient
from nbconvert import PythonExporter

class MetricService:
    def __init__(self):
        self.CLONE_DIRECTORY = "clone-repos"
        self.MONGO_URL = os.getenv('MONGO_URL')
        self.MONGO_DB = os.getenv('MONGO_DB')
        self.collection = self._get_mongo_collection('metrics')
        self.project_id = None
        self.project_path = None

    def _get_mongo_collection(self, collection_name):
        if not (self.MONGO_URL and self.MONGO_DB):
            raise Exception("Could not load env variables")
        client = MongoClient(self.MONGO_URL)
        return client[self.MONGO_DB][collection_name]

    def set_project(self, project_id, project_path):
        self.project_id = project_id
        self.project_path = project_path

    def convert_notebooks_to_python(self):
        """
        Find all .ipynb files in the project directory and convert them to .py files
        using nbconvert. The .py files are created in the same directory as the notebooks.
        """
        try:
            project_full_path = os.path.join(self.CLONE_DIRECTORY, self.project_path)
            print(f'Searching for Jupyter notebooks in: {project_full_path}')
            
            converted_count = 0
            exporter = PythonExporter()
            
            # Walk through all directories in the project
            for root, dirs, files in os.walk(project_full_path):
                for file in files:
                    if file.endswith('.ipynb'):
                        notebook_path = os.path.join(root, file)
                        output_path = notebook_path.replace('.ipynb', '.py')
                        
                        try:
                            # Convert notebook to Python script
                            print(f'Converting notebook: {notebook_path}')
                            (body, resources) = exporter.from_filename(notebook_path)
                            
                            # Write the converted Python code
                            with open(output_path, 'w', encoding='utf-8') as f:
                                f.write(body)
                            
                            converted_count += 1
                            print(f'Successfully converted: {file} -> {os.path.basename(output_path)}')
                            
                        except Exception as e:
                            print(f'Error converting notebook {notebook_path}: {e}')
                            # Continue with other notebooks even if one fails
                            continue
            
            print(f'Notebook conversion complete. Converted {converted_count} file(s)')
            return True
            
        except Exception as e:
            print(f'Error in notebook conversion process: {e}')
            return False

    def run_linter(self):
        try:
            # Convert any Jupyter notebooks to Python files before linting
            self.convert_notebooks_to_python()
            
            print('Running pylint on project at:', f"./{self.CLONE_DIRECTORY}/{self.project_path}")
            output_stream = StringIO()
            old_sysout = sys.stdout
            sys.stdout = output_stream
            reporter = JSON2Reporter()
            pylint_args = [
                '--rcfile=./src/services/pylintrc', 
                '--enable-all-extensions', 
                '--output-format=json',
                f"./{self.CLONE_DIRECTORY}/{self.project_path}",
            ]
            Run(pylint_args, reporter=reporter, exit=False)

            sys.stdout = old_sysout
            json_output = output_stream.getvalue()
            json_output = json.loads(json_output)

            # add project id to the json output
            for item in json_output:
                item['project_id'] = self.project_id

            if json_output:
                self.save_metrics(json_output, 'metrics')
            self.get_raw_metrics()

            print('Pylint run was successful')
            return True

        except Exception as e:
            print(f'Error running pylint: {e}', file=old_sysout)
            return False

    def run_jscpd(self):
        """
        Run jscpd (JavaScript Copy Paste Detector) on the project
        and save results to MongoDB
        """
        try:
            project_path = f"./{self.CLONE_DIRECTORY}/{self.project_path}"
            print(f'Running jscpd on project at: {project_path}')
            
            # Create a temporary directory for jscpd output
            temp_output_dir = tempfile.mkdtemp()
            temp_output_file = os.path.join(temp_output_dir, 'jscpd-report.json')
            
            # Run jscpd command with JSON output
            jscpd_args = [
                'npx', 'jscpd',
                '--format', 'python',
                '--reporters', 'json',
                '--output', temp_output_dir,
                '--min-lines', '3',  # Minimum lines to consider as duplication
                '--min-tokens', '30',  # Minimum tokens to consider as duplication
                project_path
            ]
            
            # Execute jscpd
            result = subprocess.run(
                jscpd_args,
                capture_output=True,
                text=True,
                timeout=300  # 5 minute timeout
            )
            
            if result.returncode != 0:
                print(f'jscpd return code: {result.returncode}')
                print(f'jscpd stdout: {result.stdout}')
                print(f'jscpd stderr: {result.stderr}')
                # jscpd might return non-zero even on success if duplicates are found
                # so we check if the output file was created
                if not os.path.exists(temp_output_file):
                    raise Exception(f'jscpd failed with return code {result.returncode}: {result.stderr}')
                else:
                    print('jscpd created output file despite non-zero return code, continuing...')
            
            # Read the JSON output
            if os.path.exists(temp_output_file):
                with open(temp_output_file, 'r') as f:
                    jscpd_output = json.load(f)
                
                # Clean up temp directory
                import shutil
                shutil.rmtree(temp_output_dir)
                
                # Process and save the jscpd results
                processed_results = self._process_jscpd_output(jscpd_output)
                
                if processed_results:
                    self.save_metrics(processed_results, 'jscpd_duplications')
                
                # Save summary statistics
                summary = self._create_jscpd_summary(jscpd_output)
                if summary:
                    self.save_metrics([summary], 'jscpd_summary')
                
                print('jscpd run was successful')
                return True
            else:
                print('jscpd output file was not created')
                return False
                
        except subprocess.TimeoutExpired:
            print('jscpd command timed out')
            # Clean up temp directory
            import shutil
            if 'temp_output_dir' in locals():
                shutil.rmtree(temp_output_dir, ignore_errors=True)
            return False
        except Exception as e:
            print(f'Error running jscpd: {e}')
            # Clean up temp directory
            import shutil
            if 'temp_output_dir' in locals():
                shutil.rmtree(temp_output_dir, ignore_errors=True)
            return False

    def _process_jscpd_output(self, jscpd_output):
        """
        Process jscpd output and add project_id to each duplication entry
        """
        processed_results = []
        
        if 'duplicates' in jscpd_output:
            for duplicate in jscpd_output['duplicates']:
                # Add project_id to each duplication entry
                duplicate['project_id'] = self.project_id
                processed_results.append(duplicate)
        
        return processed_results

    def _create_jscpd_summary(self, jscpd_output):
        """
        Create a summary document from jscpd output
        """
        if 'statistics' in jscpd_output:
            summary = {
                'project_id': self.project_id,
                'total_files': jscpd_output['statistics'].get('files', 0),
                'total_lines': jscpd_output['statistics'].get('lines', 0),
                'duplicated_lines': jscpd_output['statistics'].get('duplicatedLines', 0),
                'duplicated_files': jscpd_output['statistics'].get('duplicatedFiles', 0),
                'percentage_duplicated': jscpd_output['statistics'].get('percentage', 0),
                'total_duplicates': len(jscpd_output.get('duplicates', [])),
                'analysis_date': jscpd_output['statistics'].get('start', ''),
                'formats': jscpd_output['statistics'].get('formats', [])
            }
            return summary
        return None

    def has_jscpd_data(self):
        """
        Check if jscpd data exists for the current project
        """
        collection = self._get_mongo_collection('jscpd_summary')
        result = collection.find_one({"project_id": self.project_id})
        return result is not None

    def get_jscpd_summary(self):
        """
        Get jscpd duplication summary for the project
        """
        collection = self._get_mongo_collection('jscpd_summary')
        result = collection.find_one({"project_id": self.project_id}, {"_id": 0})  # Exclude _id field
        return result

    def get_jscpd_duplications(self):
        """
        Get all jscpd duplications for the project
        """
        collection = self._get_mongo_collection('jscpd_duplications')
        duplications = list(collection.find({"project_id": self.project_id}, {"_id": 0}))  # Exclude _id field
        
        # Clean up file paths by removing clone-repos prefix
        clone_prefix = f"{self.CLONE_DIRECTORY}/{self.project_path}/"
        for duplication in duplications:
            # Clean firstFile.name
            if 'firstFile' in duplication and 'name' in duplication['firstFile']:
                if duplication['firstFile']['name'].startswith(clone_prefix):
                    duplication['firstFile']['name'] = duplication['firstFile']['name'][len(clone_prefix):]
            
            # Clean secondFile.name
            if 'secondFile' in duplication and 'name' in duplication['secondFile']:
                if duplication['secondFile']['name'].startswith(clone_prefix):
                    duplication['secondFile']['name'] = duplication['secondFile']['name'][len(clone_prefix):]
        
        return duplications

    def get_most_duplicated_files(self, limit=10):
        """
        Get files with the most duplications
        """
        pipeline = [
            {"$match": {"project_id": self.project_id}},
            {"$group": {
                "_id": "$firstFile.name",
                "duplication_count": {"$sum": 1},
                "total_duplicated_lines": {"$sum": "$linesCount"}
            }},
            {"$sort": {"duplication_count": -1}},
            {"$limit": limit},
            {"$project": {
                "_id": 0,
                "file_name": "$_id",
                "duplication_count": "$duplication_count",
                "total_duplicated_lines": "$total_duplicated_lines"
            }}
        ]
        
        collection = self._get_mongo_collection('jscpd_duplications')
        results = list(collection.aggregate(pipeline))
        
        # Clean up file paths by removing clone-repos prefix
        clone_prefix = f"{self.CLONE_DIRECTORY}/{self.project_path}/"
        for result in results:
            if result["file_name"].startswith(clone_prefix):
                result["file_name"] = result["file_name"][len(clone_prefix):]
        
        return results

    def count_files_affected_by_duplications(self):
        """
        Count the number of distinct files affected by duplications using Python sets
        """
        duplications = self.get_jscpd_duplications()
        
        # Use a set to store unique file paths
        affected_files = set()
        
        for duplication in duplications:
            # Add both first file and second file to the set
            if 'firstFile' in duplication and 'name' in duplication['firstFile']:
                affected_files.add(duplication['firstFile']['name'])
            
            if 'secondFile' in duplication and 'name' in duplication['secondFile']:
                affected_files.add(duplication['secondFile']['name'])
        
        # Return the count of unique files
        return len(affected_files)

    def get_size_metrics(self):
        pipeline = [
            {"$match": {
                "project_id": self.project_id,
            }},
            {"$group": {
                "_id": None,
                "total_lines": {
                    "$sum": "$num_lines"
                },
                "total_classes": {
                    "$sum": "$num_classes"
                },
                "total_functions": {
                    "$sum": "$num_functions"
                },
                "total_class_lines": {
                    "$sum": "$class_lines"
                },
                "total_function_lines": {
                    "$sum": "$function_lines"
                }
            }}
        ]

        collection = self._get_mongo_collection('raw_metrics')
        cursor = collection.aggregate(pipeline)
        result = list(cursor)
        if result:
            result = result[0]
            return [
                result['total_lines'], 
                result['total_classes'], 
                result['total_functions'],
                result.get('total_class_lines', 0),
                result.get('total_function_lines', 0)
            ]

    def save_metrics(self, document, collection_name):
        collection = self._get_mongo_collection(collection_name)
        collection.insert_many(document)

    def delete_all_metrics(self, project_id):
        """
        Delete all metrics data for a specific project from all collections.
        
        Args:
            project_id (str): The project ID whose metrics should be deleted
            
        Returns:
            dict: Summary of deleted documents from each collection
        """
        try:
            collections_to_clean = ['metrics', 'raw_metrics', 'jscpd_duplications', 'jscpd_summary']
            deletion_summary = {}
            
            for collection_name in collections_to_clean:
                collection = self._get_mongo_collection(collection_name)
                result = collection.delete_many({"project_id": project_id})
                deletion_summary[collection_name] = result.deleted_count
                print(f"Deleted {result.deleted_count} documents from {collection_name} for project {project_id}")
            
            return deletion_summary
            
        except Exception as e:
            print(f'Error deleting metrics for project {project_id}: {e}')
            raise

    def calculate_most_common_antipatterns(self):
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
            {"$project": {
                "_id": 0,
                "name": "$_id.symbol",
                "count": "$count"
            }}
        ]

        cursor = self.collection.aggregate(pipeline)

        return list(cursor)

    def calculate_most_problematic_modules(self):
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
            {"$project": {
                "_id": 0,
                "module": "$_id.path",
                "count": "$count"
            }}
        ]

        cursor = self.collection.aggregate(pipeline)
        results = list(cursor)
        
        # Clean up module paths by removing clone-repos prefix
        clone_prefix = f"{self.CLONE_DIRECTORY}/{self.project_path}/"
        for result in results:
            if result["module"].startswith(clone_prefix):
                result["module"] = result["module"][len(clone_prefix):]
        
        return results

    def get_raw_metrics(self):
        total_lines = 0
        total_classes = 0
        total_functions = 0

        if not (self.CLONE_DIRECTORY and self.project_path):
            raise Exception("Could not load env variables")

        queue = [os.path.join(self.CLONE_DIRECTORY, self.project_path)]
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

        return True

    def count_module_items(self, filepath: str):
        print(filepath)
        with open(filepath, 'r', encoding='utf-8-sig') as f:
            source = f.read()

        lines = source.splitlines()
        num_lines = 0

        for line in lines:
            stripped_line = line.strip()
            if stripped_line and not stripped_line.startswith('#'):
                num_lines += 1

        tree = ast.parse(source, filename=filepath)                                                                                                     

        class_count = 0
        function_count = 0
        class_lines = 0
        function_lines = 0

        # Count lines within each class and top-level function
        for node in tree.body:
            if isinstance(node, ast.ClassDef):
                class_count += 1
                # Count lines in the class (from start to end line)
                if hasattr(node, 'end_lineno') and hasattr(node, 'lineno'):
                    class_lines += self._count_non_empty_lines(lines, node.lineno - 1, node.end_lineno)
                    
            elif isinstance(node, ast.FunctionDef) or isinstance(node, ast.AsyncFunctionDef):
                function_count += 1
                # Count lines in top-level functions
                if hasattr(node, 'end_lineno') and hasattr(node, 'lineno'):
                    function_lines += self._count_non_empty_lines(lines, node.lineno - 1, node.end_lineno)
        
        # Count methods within classes (not nested functions within methods)
        for node in ast.walk(tree):
            if isinstance(node, ast.ClassDef):
                for item in node.body:
                    if isinstance(item, ast.FunctionDef) or isinstance(item, ast.AsyncFunctionDef):
                        function_count += 1
                        # Count lines in methods
                        if hasattr(item, 'end_lineno') and hasattr(item, 'lineno'):
                            function_lines += self._count_non_empty_lines(lines, item.lineno - 1, item.end_lineno)

        self.save_metrics([{
            "path": filepath,
            "num_lines": num_lines,
            "num_classes": class_count,
            "num_functions": function_count,
            "class_lines": class_lines,
            "function_lines": function_lines,
            "project_id": self.project_id
        }], 'raw_metrics')

        return num_lines, class_count, function_count
    
    def _count_non_empty_lines(self, lines, start_idx, end_idx):
        """Count non-empty, non-comment lines in a range."""
        count = 0
        for i in range(start_idx, min(end_idx, len(lines))):
            stripped_line = lines[i].strip()
            if stripped_line and not stripped_line.startswith('#'):
                count += 1
        return count

    def get_treemap_data(self):
        pipeline = [
            {"$match": {
                "project_id": self.project_id,
            }},
            {"$lookup": {
                "from": "metrics",
                "localField": "path",
                "foreignField": "path",
                "as": "count"
            }},
            {"$match": {
                "num_lines": { "$gt": 0 }
            }},
            {"$project": {
                "_id": 0,
                "name": "$path",
                "num_lines": "$num_lines",
                "num_classes": "$num_classes",
                "num_functions": "$num_functions",
                "count": {
                    "$size": "$count"
                }
            }}
        ]

        collection = self._get_mongo_collection('raw_metrics')
        cursor = collection.aggregate(pipeline)
        results = list(cursor)
        
        # Clean up file paths by removing clone-repos prefix
        clone_prefix = f"{self.CLONE_DIRECTORY}/{self.project_path}/"
        for result in results:
            if result["name"].startswith(clone_prefix):
                result["name"] = result["name"][len(clone_prefix):]
        
        return results
    
    def get_ocurrences_by_code_smell(self, project_id, code_smell):
        print(f"Getting occurrences for code smell: {code_smell} in project: {project_id}")


        pipeline = [
            {"$match": {
                "project_id": project_id,
                "symbol": code_smell
            }},
            {"$project": {
            "_id": 0,
            "project_id": 1,
            "symbol": 1,
            "path": 1,
            "line": 1,
            "column": 1,
            "message": 1,
            "type": 1
            }}
        ]

        cursor = self.collection.aggregate(pipeline)
        results = list(cursor)
        
        # Clean up paths in the results
        clone_prefix = f"{self.CLONE_DIRECTORY}/{self.project_path}/"
        for result in results:
            if result["path"].startswith(clone_prefix):
                result["path"] = result["path"][len(clone_prefix):]
        
        return results

    def get_ocurrences_by_module(self, project_id, module):
        print(f"Getting occurrences for module: {module} in project: {project_id}")
        
        # Convert cleaned module path back to full database path for query
        clone_prefix = f"{self.CLONE_DIRECTORY}/{self.project_path}/"
        full_module_path = clone_prefix + module if not module.startswith(clone_prefix) else module

        pipeline = [
            {"$match": {
                "project_id": project_id,
                "path": full_module_path
            }},
            {"$project": {
                "_id": 0,
                "project_id": 1,
                "symbol": 1,
                "path": 1,
                "line": 1,
                "column": 1,
                "message": 1,
                "type": 1
            }}
        ]

        cursor = self.collection.aggregate(pipeline)
        results = list(cursor)
        
        # Clean up paths in the results
        for result in results:
            if result["path"].startswith(clone_prefix):
                result["path"] = result["path"][len(clone_prefix):]
        
        return results
        
    def calculate_quality_metrics(self):
        """
        Calculate quality metrics based on code smells, lines of code, classes, and functions.
        Uses project-specific constants for the calculation.
        Returns a dictionary with quality score and related metrics.
        """
        import math
        from src.services.ProjectService import ProjectService
        
        # Get raw metrics
        raw_metrics = self.get_size_metrics()
        if not raw_metrics:
            return {
                "quality_score": 100,
                "avg_lines_per_function": 0,
                "avg_lines_per_class": 0,
                "issues_density": 0,
                "duplicated_code_percentage": 0
            }
        
        # Get project-specific quality constants
        project_service = ProjectService()
        project_data = project_service.get_project_by_id(self.project_id)
        
        # Default constants if not defined in the project
        quality_constants = project_data.get('quality_constants', {
            'issues_weight': 0.6,
            'class_size_weight': 0.25,
            'function_size_weight': 0.15,
            'issues_factor': 0.01,
            'class_size_factor': 0.005,
            'function_size_factor': 0.003
        }) if project_data else {
            'issues_weight': 0.6,
            'class_size_weight': 0.25,
            'function_size_weight': 0.15,
            'issues_factor': 0.01,
            'class_size_factor': 0.005,
            'function_size_factor': 0.003
        }
        
        total_lines = raw_metrics[0]
        total_classes = raw_metrics[1]
        total_functions = raw_metrics[2]
        total_class_lines = raw_metrics[3]
        total_function_lines = raw_metrics[4]
        
        # Get total code smells
        pipeline = [
            {"$match": {
                "project_id": self.project_id,
            }},
            {"$count": "total"}
        ]
        
        cursor = self.collection.aggregate(pipeline)
        result = list(cursor)
        total_code_smells = result[0]["total"] if result else 0
        
        # Calculate metrics
        issues_density = (total_code_smells / total_lines) * 100 if total_lines > 0 else 0
        avg_lines_per_class = total_class_lines / total_classes if total_classes > 0 else 0
        avg_lines_per_function = total_function_lines / total_functions if total_functions > 0 else 0
        
        # Calculate quality score using project-specific constants
        issues_score = math.exp(-quality_constants['issues_factor'] * issues_density)
        class_size_score = math.exp(-quality_constants['class_size_factor'] * avg_lines_per_class)
        function_size_score = math.exp(-quality_constants['function_size_factor'] * avg_lines_per_function)
        
        quality_score = round((
            issues_score * quality_constants['issues_weight'] +
            class_size_score * quality_constants['class_size_weight'] +
            function_size_score * quality_constants['function_size_weight']
        ) * 100)
        
        # Get duplicated code percentage from jscpd
        jscpd_summary = self.get_jscpd_summary()
        duplicated_code_percentage = jscpd_summary.get('percentage_duplicated', 0) if jscpd_summary else 0
        
        # Include the constants used for calculation in the response
        return {
            "quality_score": quality_score,
            "avg_lines_per_function": round(avg_lines_per_function),
            "avg_lines_per_class": round(avg_lines_per_class),
            "issues_density": round(issues_density, 2),
            "duplicated_code_percentage": round(duplicated_code_percentage, 2),
            "constants_used": quality_constants
        }