"""Ponto de entrada da função Python na Vercel."""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from _app.main import app  # noqa: E402,F401
