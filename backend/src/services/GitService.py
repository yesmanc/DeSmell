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
            Repo.clone_from(repo_url, full_path)
            return folder_name
        except Exception as e:
            print(f"Error cloning repository: {e}")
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
        top_level = []
        full_path = os.path.join(self.CLONE_DIRECTORY, folder_name)
        for name in os.listdir(full_path):
            if os.path.isdir(os.path.join(full_path, name)) and not name.startswith('.'):
                top_level.append(name)

        return top_level
