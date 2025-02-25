from flask import Flask, request
from flask_cors import CORS
from utils import clone_repository, get_directory_structure, run_pylint, get_sha_information, get_project_name
import jwt
import datetime
import json
from os import getenv
from dotenv import load_dotenv

SECRET = getenv('SECRET_KEY')

app = Flask(__name__)
CORS(app, origins=["*"])

@app.route("/clone-repo", methods=["POST"])
def clone():
    """
    This route clones a repo from Github or Gitlab.
    """
    body = request.get_json()
    clone_repository(body['url'])
    dirs = get_directory_structure()

    return {"message": "ok", "dirs": dirs, "success": True}, 200

@app.route("/select-folder", methods=["POST"])
def select_folder():
    """
    This route selects a folder to be used for the project.
    """
    body = request.get_json()
    commit_hash = get_sha_information()
    payload = {
        "repo-name": get_project_name(),
        "folder": body,
        "hash": commit_hash,
        "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=1)
    }
    token = jwt.encode(payload, SECRET, 'HS256')
    
    return {'message': 'ok', 'token': token}, 200

@app.route("/get-infos", methods=['POST'])
def get_infos():
    body = request.get_json()
    user_token = body['token']

    try: 
        payload = jwt.decode(user_token, SECRET, 'HS256')
        return {'project-name': payload['repo-name'], 'message': 'ok'}, 200
    except Exception as e:
        print(f"Error type: {type(e).__name__}. Error: {e}")
        return {'message': 'bad'}, 401
    
@app.route("/get-data", methods=['POST'])
def get_data():
    body = request.get_json()
    user_token = body['token']

    try: 
        payload = jwt.decode(user_token, SECRET, 'HS256')
        folder_name = payload['folder']
        run_pylint(folder_name)

        with open('pylint_output.json', 'r') as f:
            data = json.load(f)

        code_smells = dict()
        for obj in data:
            if obj.get("type") == "refactor":
                if obj.get("message-id") in code_smells:
                    code_smells[obj.get("message-id")]["counter"] += 1
                else:
                    code_smells[obj.get("message-id")] = {"counter": 1, "message": obj.get("symbol")}

        return {'data': code_smells, 'message': 'ok'}, 200
    except Exception as e:
        print(f"Error type: {type(e).__name__}. Error: {e}")
        return {'message': 'bad'}, 401

if __name__ == '__main__':
    load_dotenv()
    app.run('0.0.0.0', 8080, debug=True)