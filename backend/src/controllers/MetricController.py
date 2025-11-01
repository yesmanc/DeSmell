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
            
            # Also run jscpd analysis
            jscpd_result = self.metricsService.run_jscpd()
            if not jscpd_result:
                print("Warning: jscpd analysis failed, continuing without duplication data")
            
            # Mark project as active after pylint succeeds (core analysis)
            # jscpd is supplementary, so we don't block on it
            self.projectService.set_project_as_active(project_id)
        else:
            # For active projects, check if jscpd data exists and run if missing
            if not self.metricsService.has_jscpd_data():
                print("Project is active but missing jscpd data, running jscpd analysis...")
                jscpd_result = self.metricsService.run_jscpd()
                if not jscpd_result:
                    print("Warning: jscpd analysis failed, continuing without duplication data")

        code_smells = self.metricsService.calculate_most_common_antipatterns()
        modules = self.metricsService.calculate_most_problematic_modules()
        raw_metrics = self.metricsService.get_size_metrics()
        treemap_data = self.metricsService.get_treemap_data()
        quality_metrics = self.metricsService.calculate_quality_metrics()
        
        # Get jscpd duplication data
        jscpd_summary = self.metricsService.get_jscpd_summary()
        jscpd_data = self.metricsService.get_jscpd_duplications()
        
        # Count distinct files affected by duplications
        files_affected_count = self.metricsService.count_files_affected_by_duplications()
        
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
            'duplication_summary': {
                **jscpd_summary['formats']['python']['total'],
                'files_affected': files_affected_count
            },
            'duplications': jscpd_data,
            'message': 'ok'
        }, 200

    def get_ocurrences_by_code_smell(self, project_id, code_smell):
        if not code_smell:
            return {"message": "code smell is required", "success": False}, 400

        # Get project info and set it in the service
        result = self.projectService.get_project_by_id(project_id)
        if not result:
            return {"message": "could not find project", "success": False}, 500
        
        self.metricsService.set_project(project_id, result['path'], result['target_folder'])

        result = self.metricsService.get_ocurrences_by_code_smell(project_id, code_smell)
        if not result:
            return {"message": "could not find code smell", "success": False}, 500

        return {'code_smell': code_smell, 'ocurrences': result, 'message': 'ok'}, 200

    def get_ocurrences_by_module(self, project_id, module):
        if not module:
            return {"message": "module is required", "success": False}, 400

        # Get project info and set it in the service
        result = self.projectService.get_project_by_id(project_id)
        if not result:
            return {"message": "could not find project", "success": False}, 500
        
        self.metricsService.set_project(project_id, result['path'], result['target_folder'])

        result = self.metricsService.get_ocurrences_by_module(project_id, module)
        if not result:
            return {"message": "could not find module", "success": False}, 500

        return {'module': module, 'ocurrences': result, 'message': 'ok'}, 200

    def run_jscpd_analysis(self, project_id):
        """
        Run jscpd analysis on a project and save results to MongoDB
        """
        result = self.projectService.get_project_by_id(project_id)
        if not result:
            return {"message": "could not find project", "success": False}, 500

        self.metricsService.set_project(project_id, result['path'], result['target_folder'])

        # Run jscpd analysis
        jscpd_result = self.metricsService.run_jscpd()
        if not jscpd_result:
            return {"message": "could not run jscpd analysis", "success": False}, 500

        return {"message": "jscpd analysis completed successfully", "success": True}, 200

    def get_jscpd_summary(self, project_id):
        """
        Get jscpd duplication summary for a project
        """
        result = self.projectService.get_project_by_id(project_id)
        if not result:
            return {"message": "could not find project", "success": False}, 500

        self.metricsService.set_project(project_id, result['path'], result['target_folder'])
        summary = self.metricsService.get_jscpd_summary()
        
        if not summary:
            return {"message": "no jscpd data found for this project", "success": False}, 404

        return {'summary': summary, 'message': 'ok'}, 200

    def get_jscpd_duplications(self, project_id):
        """
        Get all jscpd duplications for a project
        """
        result = self.projectService.get_project_by_id(project_id)
        if not result:
            return {"message": "could not find project", "success": False}, 500

        self.metricsService.set_project(project_id, result['path'], result['target_folder'])
        duplications = self.metricsService.get_jscpd_duplications()

        return {'duplications': duplications, 'message': 'ok'}, 200

    def get_most_duplicated_files(self, project_id):
        """
        Get files with the most duplications
        """
        result = self.projectService.get_project_by_id(project_id)
        if not result:
            return {"message": "could not find project", "success": False}, 500

        self.metricsService.set_project(project_id, result['path'], result['target_folder'])
        most_duplicated = self.metricsService.get_most_duplicated_files()

        return {'most_duplicated_files': most_duplicated, 'message': 'ok'}, 200