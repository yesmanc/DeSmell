from flask import Flask, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app, origins=["*"])

@app.route("/clone-repo", methods=["POST"])
def clone():
    """
    This route clones a repo from Github or Gitlab.
    """
    body = request.get_json()
    print(body)
    return {"message": "ok"}, 200

if __name__ == '__main__':
    app.run('0.0.0.0', 8080, debug=True)