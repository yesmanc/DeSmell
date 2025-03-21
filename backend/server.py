from flask import Flask, request
from flask_cors import CORS
from dotenv import load_dotenv
import utils as ut
import auth
import metrics

app = Flask(__name__)
CORS(app, origins=["*"])

@app.route("/clone-repo", methods=["POST"])
def clone():
    """
    This route clones a repo from Github or Gitlab.
    """
    body = request.get_json()
    ut.clone_repository(body['url'])
    dirs = ut.get_directory_structure()

    return {"message": "ok", "dirs": dirs, "success": True}, 200

@app.route("/select-folder", methods=["POST"])
def select_folder():
    """
    This route selects a folder to be used for the project.
    """
    body = request.get_json()
    commit_hash = ut.get_sha_information()
    payload = {
        "repo-name": ut.get_project_name(),
        "folder": body,
        "hash": commit_hash,
    }
    token = auth.make_token(payload)

    return {'message': 'ok', 'token': token}, 200

@app.route("/get-infos", methods=['POST'])
def get_infos():
    body = request.get_json()
    user_token = body['token']
    payload = auth.get_payload(user_token)
    return {'project-name': payload['repo-name'], 'message': 'ok'}, 200

@app.route("/get-data", methods=['POST'])
def get_data():
    body = request.get_json()
    user_token = body['token']

    payload = auth.get_payload(user_token)
    folder_name = payload['folder']

    print(f"I will run in folder {folder_name}")
    metrics.run_linter(folder_name)
    code_smells = metrics.calculate_most_common_antipatterns()
    modules = metrics.calculate_most_problematic_modules()
    raw_metrics = metrics.get_raw_metrics(folder_name)
    return {'code_smells': code_smells, 'modules': modules, 'raw': raw_metrics, 'message': 'ok'}, 200

if __name__ == '__main__':
    load_dotenv()
    app.run('0.0.0.0', 8080, debug=True)
