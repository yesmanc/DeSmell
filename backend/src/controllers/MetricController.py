from flask import request

from src.services.ProjectService import ProjectService
from src.services.UserService import UserService
from src.services.MetricService import MetricService

class MetricController:
    def __init__(self):
        self.userService = UserService()
        self.metricsService = MetricService()
        self.projectService = ProjectService()

    def get_infos(self, project_id):
        result = self.projectService.get_project_by_id(project_id)
        if not result:
            return {"message": "could not find project", "success": False}, 500

        return {'project-name': result['name'], 'message': 'ok'}, 200

    def get_data(self, project_id):
        print(f"I will run in this project: {project_id}")

        result = self.projectService.get_project_by_id(project_id)
        if not result:
            return {"message": "could not find project", "success": False}, 500

        self.metricsService.set_project(project_id, result['path'], result['target_folder'])

        is_project_active = self.projectService.is_project_active(project_id)
        if not is_project_active:
            result = self.metricsService.run_linter()
            if not result:
                return {"message": "could not run linter", "success": False}, 500
            self.projectService.set_project_as_active(project_id)

        code_smells = self.metricsService.calculate_most_common_antipatterns()
        modules = self.metricsService.calculate_most_problematic_modules()
        raw_metrics = self.metricsService.get_size_metrics()
        treemap_data = self.metricsService.get_treemap_data()
        quality_metrics = self.metricsService.calculate_quality_metrics()
        
        # Get project data again to include quality thresholds
        project_data = self.projectService.get_project_by_id(project_id)
        quality_thresholds = project_data.get('quality_thresholds', {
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
        
        return {
            'code_smells': code_smells, 
            'modules': modules,
            'raw': raw_metrics,
            'treemap': treemap_data,
            'quality_metrics': quality_metrics,
            'quality_thresholds': quality_thresholds,
            'message': 'ok'
        }, 200

    def get_ocurrences_by_code_smell(self, project_id, code_smell):
        if not code_smell:
            return {"message": "code smell is required", "success": False}, 400

        result = self.metricsService.get_ocurrences_by_code_smell(project_id, code_smell)
        if not result:
            return {"message": "could not find code smell", "success": False}, 500

        return {'code_smell': code_smell, 'ocurrences': result, 'message': 'ok'}, 200

    def get_ocurrences_by_module(self, project_id, module):
        if not module:
            return {"message": "module is required", "success": False}, 400

        result = self.metricsService.get_ocurrences_by_module(project_id, module)
        if not result:
            return {"message": "could not find module", "success": False}, 500

        return {'module': module, 'ocurrences': result, 'message': 'ok'}, 200