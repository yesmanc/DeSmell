import sys
from io import StringIO
from pylint.lint import Run
from pylint.reporters.json_reporter import JSON2Reporter
import json

CLONE_DIRECTORY = "cloned_repo"

def run_linter(folder_name: str):
    try:
        output_stream = StringIO()
        old_sysout = sys.stdout
        sys.stdout = output_stream

        reporter = JSON2Reporter()
        pylint_args = ['--enable-all-extensions', '--output-format=json', f"./{CLONE_DIRECTORY}/{folder_name}"] 
        Run(pylint_args, reporter=reporter, exit=False)

        sys.stdout = old_sysout

        json_output = output_stream.getvalue()
        print(len(json_output))
        with open('pylint_output.json', 'w') as f:
            f.write(json_output)
            
        print('Pylint run was successful')
        
    except Exception as e:
        print(f'Error running pylint: {e}')

def calculate_most_common_antipatterns():
    with open('pylint_output.json', 'r') as f:
        data = json.load(f)
        code_smells = dict()
        for obj in data:
            if obj.get("type") == "refactor":
                if obj.get("message-id") in code_smells:
                    code_smells[obj.get("message-id")]["counter"] += 1
                else:
                    code_smells[obj.get("message-id")] = {"counter": 1, "message": obj.get("symbol")}

        return code_smells
