import sys
from io import StringIO
from pylint.lint import Run
from pylint.reporters.json_reporter import JSON2Reporter
import ast
import json
import os

class MetricService:
    def __init__(self):
        self.CLONE_DIRECTORY = "clone-repos"
        self.repo_url = None

