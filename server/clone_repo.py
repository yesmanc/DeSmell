import subprocess
import os

CLONE_DIRECTORY = "cloned_repo"

def clone_repository(repo_url: str):
    if not os.path.exists(CLONE_DIRECTORY):
        subprocess.run(['git', 'clone', repo_url, CLONE_DIRECTORY], check=True)
    else:
        print(f"Directory '{CLONE_DIRECTORY}' already exists. Skipping clone...")

def run_pylint(folder_name: str):
    pylint_command = ['pylint', '--output-format=json', '--reports=y', '.']    
    try:
        with open('pylint_output.json', 'w') as f:
            subprocess.run(pylint_command, stdout=f, cwd=f"{CLONE_DIRECTORY}/{folder_name}" , stderr=subprocess.PIPE, text=True, check=True)
        print("Pylint completed successfully.")
        
    except subprocess.CalledProcessError as e:
        print(f"Error running pylint: {e}")
        print(f"Pylint stderr: {e.stderr}")

def get_directory_structure():
    return [name for name in os.listdir(CLONE_DIRECTORY) if os.path.isdir(os.path.join(CLONE_DIRECTORY, name)) and not name.startswith('.')]