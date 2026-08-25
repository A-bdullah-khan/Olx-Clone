#!/usr/bin/env bash
# Always runs manage.py through this project's venv, regardless of which
# Python (if any) is active in the calling shell - this is what actually
# prevents the "Error loading psycopg2 or psycopg module" failure that
# happens when a fresh terminal falls back to system Python.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -x "venv/bin/python" ]; then
  echo "venv not found at Backend/venv - create it first: python3 -m venv venv && venv/bin/pip install -r requirements.txt" >&2
  exit 1
fi

exec venv/bin/python manage.py runserver "$@"
