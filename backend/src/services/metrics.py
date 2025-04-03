import sys
from io import StringIO
from pylint.lint import Run
from pylint.reporters.json_reporter import JSON2Reporter
import ast
import json
import os

import src.services.db as db

CLONE_DIRECTORY = "cloned_repo"

def run_linter(folder_name: str):
    try:
        output_stream = StringIO()
        old_sysout = sys.stdout
        sys.stdout = output_stream

        reporter = JSON2Reporter()
        pylint_args = [
            '--rcfile=./src/services/pylintrc',
            '--enable-all-extensions', 
            '--output-format=json',
            f"./{CLONE_DIRECTORY}/{folder_name}"
        ]
        Run(pylint_args, reporter=reporter, exit=False)

        sys.stdout = old_sysout

        json_output = output_stream.getvalue()
        json_output = json.loads(json_output)
        print(len(json_output))

        db.save_metrics(json_output)

        print('Pylint run was successful')

    except Exception as e:
        print(f'Error running pylint: {e}')


def get_raw_metrics(folder_name: str):
    total_lines = 0
    total_classes = 0
    total_functions = 0

    queue = [os.path.join(CLONE_DIRECTORY, folder_name)]
    while queue:
        current_path = queue.pop(0)
        if current_path.endswith('.py'):
            l, c, f = count_module_items(current_path)
            total_lines += l
            total_classes += c
            total_functions += f

        if os.path.isdir(current_path):
            for subpath in os.listdir(current_path):
                queue.append(os.path.join(current_path, subpath))

    return [total_lines, total_classes, total_functions]

def count_module_items(filepath: str):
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

    db.save_raw_metrics({
        "path": filepath,
        "num_lines": num_lines,
        "num_classes": class_count,
        "num_functions": function_count
    })

    return num_lines, class_count, function_count

def calculate_most_common_antipatterns():
    code_smells = db.get_metrics_docs()
    return code_smells

def calculate_most_problematic_modules():
    modules = db.get_modules_problems()
    return modules
