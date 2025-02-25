import subprocess
import os

CLONE_DIRECTORY = "cloned_repo"

def clone_repository(repo_url: str):
    if os.path.exists(CLONE_DIRECTORY):
        subprocess.run(['chmod', '-R', '777', CLONE_DIRECTORY], check=True)
        subprocess.run(['rm', '-r', CLONE_DIRECTORY], check=True)
    subprocess.run(['git', 'clone', repo_url, CLONE_DIRECTORY], check=True)

def get_sha_information():
    if os.path.exists(CLONE_DIRECTORY):
        result = subprocess.run(
            ['git', 'rev-parse', 'HEAD'],
            cwd=CLONE_DIRECTORY, 
            check=True, 
            stdout=subprocess.PIPE, 
            text=True
        )
        return result.stdout

def get_project_name():
    if os.path.exists(CLONE_DIRECTORY):
        
        result = subprocess.run(
            ['git', 'remote', 'get-url', 'origin'],
            cwd=CLONE_DIRECTORY,
            check=True,
            stdout=subprocess.PIPE,
            text=True
        )

        url = result.stdout.strip()
        project_name = os.path.splitext(os.path.basename(url))[0]
        return project_name
    else:
        raise FileNotFoundError(f"The directory '{CLONE_DIRECTORY}' does not exist.")


def run_pylint(folder_name: str):
    print("entrei")
    pylint_command = ['pylint', '--output-format=json', '--reports=y', '--enable-all-extensions', '.']    
    try:
        with open('pylint_output.json', 'w') as f:
            subprocess.run(pylint_command, stdout=f, cwd=f"{CLONE_DIRECTORY}/{folder_name}" , stderr=subprocess.PIPE, text=True, check=True)

    except subprocess.CalledProcessError as e:
        print(f"Error running pylint: {e}")
        print(f"Pylint stderr: {e.stderr}")

def get_directory_structure():
    return [name for name in os.listdir(CLONE_DIRECTORY) if os.path.isdir(os.path.join(CLONE_DIRECTORY, name)) and not name.startswith('.')]