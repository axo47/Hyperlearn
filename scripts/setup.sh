#!/usr/bin/env bash
# Prépare Hyperlearn sur cette machine : outils, benchmarks légers, état des IA.
# Usage : ./scripts/setup.sh [profils de benchmarks...]     (par défaut : core)
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v uv >/dev/null; then
  echo "uv est requis : https://docs.astral.sh/uv/getting-started/installation/" >&2
  exit 1
fi

[ $# -gt 0 ] || set -- core

uv sync --locked
uv run --no-sync hyperlearn bench install "$@"
echo
uv run --no-sync hyperlearn ai status
echo
echo "Ensuite : uv run hyperlearn ai login, puis une première évaluation (voir README.md)."
