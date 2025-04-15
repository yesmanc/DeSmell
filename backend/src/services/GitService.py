import os
from git import Repo

class GitService:
    def __init__(self, repo_url):
        self.CLONE_DIRECTORY = "clone-repos"
        self.repo_url = repo_url

    def clone_repository(self):
        Repo.clone_from(self.repo_url, self.CLONE_DIRECTORY)

    def get_sha_information(self):
        repo = Repo(f"{self.CLONE_DIRECTORY}/{self.repo_url}")
        return repo.head.commit.hexsha

    def get_project_name(self, ):
        repo = Repo(f"{self.CLONE_DIRECTORY}/{self.repo_url}")
        url = repo.remotes.origin.url
        project_name = url.split('/')[-1].replace('.git', '')
        return project_name

    def get_directory_structure(self):
        top_level = []
        for name in os.listdir(self.CLONE_DIRECTORY):
            if os.path.isdir(os.path.join(self.CLONE_DIRECTORY, name)) and not name.startswith('.'):
                top_level.append(name)

        return top_level
