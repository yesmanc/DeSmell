import sys
from io import StringIO
from pylint.lint import Run
from pylint.reporters.json_reporter import JSON2Reporter
import json

import db

CLONE_DIRECTORY = "cloned_repo"

def run_linter(folder_name: str):
    try:
        output_stream = StringIO()
        old_sysout = sys.stdout
        sys.stdout = output_stream

        reporter = JSON2Reporter()
        pylint_args = ['-j', '0' ,'--enable-all-extensions', '--output-format=json', f"./{CLONE_DIRECTORY}/{folder_name}"] 
        Run(pylint_args, reporter=reporter, exit=False)

        sys.stdout = old_sysout

        json_output = output_stream.getvalue()
        json_output = json.loads(json_output)
        print(len(json_output))

        db.save_to_db(json_output)

        print('Pylint run was successful')

    except Exception as e:
        print(f'Error running pylint: {e}')

def calculate_most_common_antipatterns():
    code_smells = db.get_metrics_docs()
    return code_smells

def calculate_most_problematic_modules():
    modules = db.get_modules_problems()
    return modules
