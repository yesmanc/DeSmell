import os
import uuid
import time
from git import Repo

class GitService:
    def __init__(self):
        self.CLONE_DIRECTORY = "clone-repos"
        self.repo_url = None

    def clone_repository(self, repo_url):
        if not os.path.exists(self.CLONE_DIRECTORY):
            os.makedirs(self.CLONE_DIRECTORY)

        folder_name = str(uuid.uuid4()) + str(int(time.time()))
        full_path = os.path.join(self.CLONE_DIRECTORY, folder_name)
        try:
            repo = Repo.clone_from(
                repo_url,
                full_path,
                multi_options=[
                    "--filter=blob:none",
                    "--no-checkout",
                ],
            )
            repo.git.sparse_checkout("init", "--no-cone")
            repo.git.sparse_checkout("set", "**/*.py", "*.py")

            try:
                current = repo.git.symbolic_ref("--short", "HEAD").strip()
            except Exception:
                current = "HEAD"
            repo.git.checkout(current if current else "HEAD")

            print(f"Successfully cloned repository with only .py files to {full_path}")
            return folder_name
        except Exception as e:
            print(f"Error cloning repository: {e}")
            if os.path.exists(full_path):
                import shutil
                shutil.rmtree(full_path)
            return None

    def get_sha_information(self, folder_name):
        repo = Repo(f"{self.CLONE_DIRECTORY}/{folder_name}")
        return repo.head.commit.hexsha

    def get_project_name(self, folder_name):
        repo = Repo(f"{self.CLONE_DIRECTORY}/{folder_name}")
        url = repo.remotes.origin.url
        project_name = url.split('/')[-1].replace('.git', '')
        return project_name

    def get_directory_structure(self, folder_name):
        top_level = ['.']
        full_path = os.path.join(self.CLONE_DIRECTORY, folder_name)
        for name in os.listdir(full_path):
            if os.path.isdir(os.path.join(full_path, name)) and not name.startswith('.'):
                top_level.append(name)

        return top_level

    def get_file_content(self, folder_name, file_path):
        """
        Read and return the content of a file in the cloned repository.
        
        Args:
            folder_name (str): The folder name where the repo is cloned
            file_path (str): The relative path to the file within the repo
            
        Returns:
            str: The content of the file
            
        Raises:
            FileNotFoundError: If the file doesn't exist
            PermissionError: If the file can't be read
        """
        try:
            # Remove clone-repos prefix if it exists in the file_path
            if file_path.startswith(f"{self.CLONE_DIRECTORY}/"):
                # Extract the folder and actual file path
                path_parts = file_path.split('/', 2)
                if len(path_parts) >= 3:
                    folder_from_path = path_parts[1]
                    actual_file_path = path_parts[2]
                    # Use the folder from the path since it's the full path
                    folder_name = folder_from_path
                    file_path = actual_file_path
            
            # Construct the full path to the file
            full_path = os.path.join(self.CLONE_DIRECTORY, folder_name, file_path)
            
            # Security check: ensure the file is within the cloned repository
            repo_path = os.path.join(self.CLONE_DIRECTORY, folder_name)
            repo_path = os.path.abspath(repo_path)
            full_path = os.path.abspath(full_path)
            
            if not full_path.startswith(repo_path):
                raise PermissionError("Access denied: file path outside repository")
            
            # Check if file exists
            if not os.path.exists(full_path):
                raise FileNotFoundError(f"File not found: {file_path}")
            
            # Check if it's actually a file (not a directory)
            if not os.path.isfile(full_path):
                raise FileNotFoundError(f"Path is not a file: {file_path}")
            
            # Read and return file content
            with open(full_path, 'r', encoding='utf-8') as file:
                return file.read()
                
        except UnicodeDecodeError:
            # Handle binary files or files with different encoding
            with open(full_path, 'r', encoding='latin-1') as file:
                return file.read()

    def delete_repository_folder(self, folder_name):
        """
        Delete a cloned repository folder.
        
        Args:
            folder_name (str): The folder name to delete
            
        Returns:
            bool: True if deletion was successful, False otherwise
        """
        try:
            import shutil
            full_path = os.path.join(self.CLONE_DIRECTORY, folder_name)
            
            if os.path.exists(full_path):
                shutil.rmtree(full_path)
                print(f"Successfully deleted repository folder: {full_path}")
                return True
            else:
                print(f"Repository folder does not exist: {full_path}")
                return False
                
        except Exception as e:
            print(f"Error deleting repository folder {folder_name}: {e}")
            return False
