from flask import Flask, request
from flask_cors import CORS
from clone_repo import clone_repository, get_directory_structure, run_pylint
import json

app = Flask(__name__)
CORS(app, origins=["*"])

@app.route("/clone-repo", methods=["POST"])
def clone():
    """
    This route clones a repo from Github or Gitlab.
    """
    body = request.get_json()
    print(body)
    
    clone_repository(body['url'])
    dirs = get_directory_structure()
    return {"message": "ok", "dirs": dirs, "success": True}, 200

@app.route("/select-folder", methods=["POST"])
def select_folder():
    """
    This route selects a folder to be used for the project.
    """
    body = request.get_json()
    print(body)
    run_pylint(body)

    with open("pylint_output.json", 'r') as f:
        data = json.load(f)
    
    return {"data": data, 'message': 'ok'}, 200

if __name__ == '__main__':
    app.run('0.0.0.0', 8080, debug=True)