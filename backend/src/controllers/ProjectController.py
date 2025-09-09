from flask import request, g

from src.services.GitService import GitService
from src.services.ProjectService import ProjectService
from src.services.UserService import UserService

class ProjectController:
    def __init__(self):
        self.projectService = ProjectService()
        self.userService = UserService()
        self.gitService = GitService()

    def get_projects(self):
        projects = self.projectService.get_projects(g.user_id)
        return {"message": "ok", "success": True, "projects": projects}, 200

    def clone(self):
        """
        This route clones a repo from Github or Gitlab.
        Optional quality_constants can be provided to customize metrics calculation.
        """
        body = request.get_json()
        folder_name = self.gitService.clone_repository(body['url'])
        project_name = self.gitService.get_project_name(folder_name)
        
        # Check if quality constants are provided in the request
        quality_constants = body.get('quality_constants')
        
        project_id = self.projectService.create_project(folder_name, project_name, g.user_id, quality_constants)
        dirs = self.gitService.get_directory_structure(folder_name)
        return {"message": "ok", "dirs": dirs, "projectId": project_id, "success": True}, 200

    def select_folder(self):
        """
        This route selects a folder to be used for the project.
        """
        body = request.get_json()
        folder = body['folder']
        project_id = body['projectId']
        result = self.projectService.select_project_folder(folder, project_id)

        if not result:
            return {"message": "could not select folder", "success": False}, 500

        return {'message': 'ok'}, 200

    def get_file_content(self, project_id, file_path):
        """
        Get the content of a file from a project's repository.
        """
        try:
            # Get project information
            project = self.projectService.get_project_by_id(project_id)
            if not project:
                return {"message": "Project not found", "success": False}, 404
            
            # Check if user owns this project
            if not self.projectService.is_project_owned_by_user(project_id, g.user_id):
                return {"message": "Unauthorized access to project", "success": False}, 403
            
            # Get file content from the cloned repository
            folder_name = project['path']
            
            # If the project has a target_folder, we need to adjust the file path
            if 'target_folder' in project and project['target_folder']:
                target_folder = project['target_folder']
                
                # If the file_path starts with the target_folder, it's already correct
                # If not, we need to prepend the target_folder
                if not file_path.startswith(target_folder + '/'):
                    # Remove the target_folder from the beginning of file_path if it exists
                    if file_path.startswith(target_folder):
                        file_path = file_path[len(target_folder):].lstrip('/')
                    # Don't prepend target_folder since the path already includes it
            
            content = self.gitService.get_file_content(folder_name, file_path)
            
            return content, 200, {'Content-Type': 'text/plain; charset=utf-8'}
            
        except FileNotFoundError as e:
            return {"message": str(e), "success": False}, 404
        except PermissionError as e:
            return {"message": str(e), "success": False}, 403
        except Exception as e:
            print(f"Error getting file content: {e}")
            import traceback
            traceback.print_exc()
            return {"message": "Internal server error", "success": False}, 500

    def delete_project(self, project_id):
        """
        Delete a project and its associated cloned repository.
        """
        try:
            # Delete the project from database and get project data
            project = self.projectService.delete_project(project_id, g.user_id)
            
            if not project:
                return {"message": "Project not found or unauthorized", "success": False}, 404
            
            # Clean up the cloned repository folder
            folder_name = project['path']
            cleanup_success = self.gitService.delete_repository_folder(folder_name)
            
            if not cleanup_success:
                print(f"Warning: Failed to clean up repository folder for project {project_id}")
                # Don't fail the request if cleanup fails, project is already deleted from DB
            
            return {
                "message": "Project deleted successfully", 
                "success": True,
                "deletedProject": {
                    "id": str(project['_id']),
                    "name": project.get('name', 'Unknown'),
                    "cleanupSuccess": cleanup_success
                }
            }, 200
            
        except Exception as e:
            print(f"Error deleting project: {e}")
            import traceback
            traceback.print_exc()
            return {"message": "Internal server error", "success": False}, 500
    
    def get_quality_constants(self, project_id):
        """
        Get the quality metric constants for a specific project.
        """
        try:
            print(f"GET quality constants for project {project_id}")
            
            # Check if user owns this project
            if not self.projectService.is_project_owned_by_user(project_id, g.user_id):
                print(f"Unauthorized access to project {project_id} by user {g.user_id}")
                return {"message": "Unauthorized access to project", "success": False}, 403
                
            # Get project data including quality constants
            project = self.projectService.get_project_by_id(project_id)
            
            if not project:
                print(f"Project {project_id} not found")
                return {"message": "Project not found", "success": False}, 404
            
            # Get quality constants or use default values
            quality_constants = project.get('quality_constants', {
                'issues_weight': 0.6,
                'class_size_weight': 0.25,
                'function_size_weight': 0.15,
                'issues_factor': 0.01,
                'class_size_factor': 0.005,
                'function_size_factor': 0.003
            })
            
            print(f"Retrieved quality constants: {quality_constants}")
            
            response = {
                "message": "Quality constants retrieved successfully", 
                "success": True, 
                "quality_constants": quality_constants
            }
            
            print(f"Sending response: {response}")
            
            return response, 200
            
        except Exception as e:
            print(f"Error getting quality constants: {e}")
            import traceback
            traceback.print_exc()
            return {"message": "Internal server error", "success": False}, 500
    
    def update_quality_constants(self, project_id):
        """
        Update the quality metric constants for a specific project.
        """
        try:
            print(f"PUT quality constants for project {project_id}")
            
            # Check if user owns this project
            if not self.projectService.is_project_owned_by_user(project_id, g.user_id):
                print(f"Unauthorized access to project {project_id} by user {g.user_id}")
                return {"message": "Unauthorized access to project", "success": False}, 403
                
            body = request.get_json()
            print(f"Request body: {body}")
            
            quality_constants = body.get('quality_constants')
            
            if not quality_constants:
                print("Missing quality_constants in request body")
                return {"message": "Quality constants are required", "success": False}, 400
                
            # Validate required fields in quality constants
            required_fields = ['issues_weight', 'class_size_weight', 'function_size_weight',
                              'issues_factor', 'class_size_factor', 'function_size_factor']
            
            missing_fields = [field for field in required_fields if field not in quality_constants]
            if missing_fields:
                print(f"Missing fields in quality constants: {missing_fields}")
                return {
                    "message": f"Missing required fields: {', '.join(missing_fields)}",
                    "success": False
                }, 400
            
            print(f"Updating quality constants: {quality_constants}")
            
            # Update quality constants
            success = self.projectService.update_quality_constants(project_id, quality_constants)
            
            if not success:
                print("Failed to update quality constants")
                return {"message": "Failed to update quality constants", "success": False}, 500
                
            print("Quality constants updated successfully")
            return {"message": "Quality constants updated successfully", "success": True}, 200
            
        except Exception as e:
            print(f"Error updating quality constants: {e}")
            import traceback
            traceback.print_exc()
            return {"message": "Internal server error", "success": False}, 500

    def get_quality_thresholds(self, project_id):
        """
        Get the quality metric thresholds for a specific project.
        """
        try:
            print(f"GET quality thresholds for project {project_id}")
            
            # Check if user owns this project
            if not self.projectService.is_project_owned_by_user(project_id, g.user_id):
                print(f"Unauthorized access to project {project_id} by user {g.user_id}")
                return {"message": "Unauthorized access to project", "success": False}, 403
                
            # Get project data including quality thresholds
            project = self.projectService.get_project_by_id(project_id)
            
            if not project:
                print(f"Project {project_id} not found")
                return {"message": "Project not found", "success": False}, 404
            
            # Get quality thresholds or use default values
            quality_thresholds = project.get('quality_thresholds', {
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
            })
            
            print(f"Retrieved quality thresholds: {quality_thresholds}")
            
            response = {
                "message": "Quality thresholds retrieved successfully", 
                "success": True, 
                "quality_thresholds": quality_thresholds
            }
            
            print(f"Sending response: {response}")
            
            return response, 200
            
        except Exception as e:
            print(f"Error getting quality thresholds: {e}")
            import traceback
            traceback.print_exc()
            return {"message": "Internal server error", "success": False}, 500
    
    def update_quality_thresholds(self, project_id):
        """
        Update the quality metric thresholds for a specific project.
        """
        try:
            print(f"PUT quality thresholds for project {project_id}")
            
            # Check if user owns this project
            if not self.projectService.is_project_owned_by_user(project_id, g.user_id):
                print(f"Unauthorized access to project {project_id} by user {g.user_id}")
                return {"message": "Unauthorized access to project", "success": False}, 403
                
            body = request.get_json()
            print(f"Request body: {body}")
            
            quality_thresholds = body.get('quality_thresholds')
            
            if not quality_thresholds:
                print("Missing quality_thresholds in request body")
                return {"message": "Quality thresholds are required", "success": False}, 400
                
            # Validate required fields in quality thresholds
            required_metrics = ['quality_score', 'duplicated_code', 'avg_lines_per_function', 'avg_lines_per_class', 'treemap_density', 'treemap_total_smells']
            
            missing_metrics = [metric for metric in required_metrics if metric not in quality_thresholds]
            if missing_metrics:
                print(f"Missing metrics in quality thresholds: {missing_metrics}")
                return {
                    "message": f"Missing required metrics: {', '.join(missing_metrics)}",
                    "success": False
                }, 400
                
            # Validate that each metric has 'good' and 'medium' thresholds
            for metric in required_metrics:
                if 'good' not in quality_thresholds[metric] or 'medium' not in quality_thresholds[metric]:
                    return {
                        "message": f"Metric {metric} must have 'good' and 'medium' thresholds",
                        "success": False
                    }, 400
            
            print(f"Updating quality thresholds: {quality_thresholds}")
            
            # Update quality thresholds
            success = self.projectService.update_quality_thresholds(project_id, quality_thresholds)
            
            if not success:
                print("Failed to update quality thresholds")
                return {"message": "Failed to update quality thresholds", "success": False}, 500
                
            print("Quality thresholds updated successfully")
            return {"message": "Quality thresholds updated successfully", "success": True}, 200
            
        except Exception as e:
            print(f"Error updating quality thresholds: {e}")
            import traceback
            traceback.print_exc()
            return {"message": "Internal server error", "success": False}, 500
