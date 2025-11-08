import pytest
from pytest_mock import MockerFixture
from src import create_app

ROUTE_BP = "repo"
CONTROLLER_PATH = "src.controllers.RepositoryController"

@pytest.fixture
def client():
    app = create_app()
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

def test_clone_repo(client, mocker: MockerFixture):
    """Test cloning a public github/gitlab repository"""

    mock_clone_repo = mocker.patch(f"{CONTROLLER_PATH}.ut.clone_repository")

    mock_file_struct = mocker.patch(f"{CONTROLLER_PATH}.ut.get_directory_structure")
    mock_file_struct.return_value = ['folder1', 'folder2']

    response = client.post(f'{ROUTE_BP}/clone-repo', json={'url': 'https://hostname/repository.git'})

    assert response.status_code == 200
    assert response.json == {"message": "ok", "dirs": ['folder1', 'folder2'], "success": True}

    mock_clone_repo.assert_called_once_with('https://hostname/repository.git')

def test_get_info(client, mocker: MockerFixture):
    """Test getting info from repository (project name)"""

    mock_get_payload = mocker.patch(f"{CONTROLLER_PATH}.auth.get_payload")
    mock_get_payload.return_value = {
        'repo-name': 'my-project',
        'folder': 'folder',
        'hash': 'randomsha'
    }

    response = client.post(f'{ROUTE_BP}/get-infos', json={'token': 'randomtoken'})

    assert response.status_code == 200
    assert response.json == {'project-name': 'my-project', 'message': 'ok'}

def test_get_data(client, mocker: MockerFixture):
    """Test getting metric data from repository"""

    mock_get_payload = mocker.patch(f"{CONTROLLER_PATH}.auth.get_payload")
    mock_get_payload.return_value = {
        'repo-name': 'my-project',
        'folder': 'folder-name',
        'hash': 'randomsha'
    }

    mock_run_linter = mocker.patch(f"{CONTROLLER_PATH}.metrics.run_linter")
    mocker.patch(f"{CONTROLLER_PATH}.metrics.calculate_most_common_antipatterns", return_value={'antipattern': 1})
    mocker.patch(f"{CONTROLLER_PATH}.metrics.calculate_most_problematic_modules", return_value={'module': 1})
    mock_get_raw_metrics = mocker.patch(f"{CONTROLLER_PATH}.metrics.get_raw_metrics", return_value={'metric': 1})

    response = client.post(f'{ROUTE_BP}/get-data', json={'token': 'randomtoken'}) 

    assert response.status_code == 200
    assert response.json == {'code_smells': {'antipattern': 1}, 'modules': {'module': 1}, 'raw': {'metric': 1}, 'message': 'ok'}

    mock_get_payload.assert_called_once_with('randomtoken')
    mock_run_linter.assert_called_once_with('folder-name')
    mock_get_raw_metrics.assert_called_once_with('folder-name')
