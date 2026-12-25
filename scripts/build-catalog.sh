#!/usr/bin/env bash
set -euo pipefail
python3.12 -m venv /tmp/sccustom-catalog-venv
PY=/tmp/sccustom-catalog-venv/bin/python
"$PY" -m pip install --disable-pip-version-check Pillow==12.1.1
"$PY" scripts/sync_product_catalog.py
"$PY" scripts/verify_product_catalog.py
