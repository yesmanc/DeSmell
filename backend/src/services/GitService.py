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
            repo.git.sparse_checkout("set", "**/*.py", "*.py", "**/*.ipynb", "*.ipynb", "README*", "readme*", "Readme*")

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
    
    def get_repository_url(self, folder_name):
        """
        Get the repository URL from the cloned repo.
        
        Args:
            folder_name (str): The folder name where the repo is cloned
            
        Returns:
            str: The repository URL (cleaned for web viewing)
        """
        try:
            repo = Repo(f"{self.CLONE_DIRECTORY}/{folder_name}")
            url = repo.remotes.origin.url
            
            # Convert git@ URLs to https:// URLs for web viewing
            if url.startswith('git@'):
                # git@github.com:user/repo.git -> https://github.com/user/repo
                url = url.replace(':', '/').replace('git@', 'https://')
            
            # Remove .git suffix if present
            url = url.replace('.git', '')
            
            return url
        except Exception as e:
            print(f"Error getting repository URL: {e}")
            return None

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

    def _strip_markdown_formatting(self, text):
        """
        Remove markdown formatting and convert to plain text.
        
        Args:
            text (str): Text with markdown formatting
            
        Returns:
            str: Plain text without markdown formatting
        """
        import re
        
        # Remove bold/italic (**, __, *, _)
        text = re.sub(r'\*\*\*(.+?)\*\*\*', r'\1', text)  # Bold+italic ***text***
        text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)      # Bold **text**
        text = re.sub(r'__(.+?)__', r'\1', text)          # Bold __text__
        text = re.sub(r'\*(.+?)\*', r'\1', text)          # Italic *text*
        text = re.sub(r'_(.+?)_', r'\1', text)            # Italic _text_
        
        # Remove inline code `code`
        text = re.sub(r'`([^`]+)`', r'\1', text)
        
        # Remove links [text](url) -> text
        text = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', text)
        
        # Remove reference-style links [text][ref] -> text
        text = re.sub(r'\[([^\]]+)\]\[[^\]]+\]', r'\1', text)
        
        # Remove HTML tags
        text = re.sub(r'<[^>]+>', '', text)
        
        # Remove strikethrough ~~text~~
        text = re.sub(r'~~(.+?)~~', r'\1', text)
        
        # Clean up multiple spaces
        text = re.sub(r'\s+', ' ', text)
        
        return text.strip()

    def get_readme_description(self, folder_name):
        """
        Extract description from README file (first 200-300 characters of actual content).
        Skips HTML, badges, images, and other markdown artifacts.
        Searches for README.md, README.rst, README.txt, README in that order.
        
        Args:
            folder_name (str): The folder name where the repo is cloned
            
        Returns:
            str: Description extracted from README, or empty string if not found
        """
        try:
            import re
            
            full_path = os.path.join(self.CLONE_DIRECTORY, folder_name)
            readme_files = ['README.md', 'README.rst', 'README.txt', 'README', 'readme.md', 'Readme.md']
            
            readme_content = None
            for readme_file in readme_files:
                readme_path = os.path.join(full_path, readme_file)
                if os.path.exists(readme_path) and os.path.isfile(readme_path):
                    try:
                        with open(readme_path, 'r', encoding='utf-8') as f:
                            readme_content = f.read()
                            break
                    except UnicodeDecodeError:
                        # Try with latin-1 encoding
                        with open(readme_path, 'r', encoding='latin-1') as f:
                            readme_content = f.read()
                            break
                    except Exception as e:
                        print(f"Error reading {readme_file}: {e}")
                        continue
            
            if not readme_content:
                return ""
            
            lines = readme_content.split('\n')
            description_lines = []
            char_count = 0
            started = False
            
            for line in lines:
                stripped = line.strip()
                
                # Skip empty lines
                if not stripped:
                    continue
                
                # Skip markdown headers (# Title)
                if stripped.startswith('#'):
                    continue
                
                # Skip RST underlines (=== or ---)
                if len(stripped) > 1 and all(c in '=-' for c in stripped):
                    continue
                
                # Skip HTML/div tags
                if '<div' in stripped.lower() or '</div>' in stripped.lower() or '<img' in stripped.lower():
                    continue
                
                # Skip markdown image syntax ![alt](url)
                if stripped.startswith('![') or stripped.startswith('<img'):
                    continue
                
                # Skip badge/shield links [text]: url
                if re.match(r'^\[[\d.]+\]:\s*http', stripped):
                    continue
                
                # Skip lines that are mostly URLs or markdown links
                if stripped.startswith('http://') or stripped.startswith('https://'):
                    continue
                
                # Skip lines with only markdown link references
                if re.match(r'^\[.*\]:\s*http', stripped):
                    continue
                
                # Skip badge markdown [![...](...)
                if stripped.startswith('[![') or stripped.startswith('[!'):
                    continue
                
                # Skip horizontal rules (---, ***, ___)
                if re.match(r'^[\*\-_]{3,}$', stripped):
                    continue
                
                # Check if line has substantial text content (not just symbols/links)
                # Clean up all markdown formatting
                text_only = self._strip_markdown_formatting(stripped)
                
                # Skip if line is too short or has no letters
                if len(text_only) < 10 or not re.search(r'[a-zA-Z]{3,}', text_only):
                    continue
                
                # This looks like actual content!
                started = True
                
                # Stop if we hit a section header after starting (## Section)
                if stripped.startswith('##'):
                    break
                
                # Add the cleaned text
                description_lines.append(text_only)
                char_count += len(text_only) + 1  # +1 for space
                
                # Stop at 250-300 characters
                if char_count >= 250:
                    break
            
            if not description_lines:
                return ""
            
            description = ' '.join(description_lines)
            
            # Truncate at sentence boundary if over 300 chars
            if len(description) > 300:
                # Try to cut at last sentence
                for i in range(min(299, len(description) - 1), 200, -1):
                    if i < len(description) and description[i] in '.!?':
                        description = description[:i+1]
                        break
                else:
                    # No sentence boundary found, hard cut
                    description = description[:297] + "..."
            
            return description
            
        except Exception as e:
            print(f"Error extracting README description: {e}")
            import traceback
            traceback.print_exc()
            return ""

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
