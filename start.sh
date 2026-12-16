#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must be set by the worker}"
export PROJECT_DIR
PORT="${PORT:-3000}"
DIST_DIR="$PROJECT_DIR/dist"
export DIST_DIR

/usr/bin/time -p test -f "$PROJECT_DIR/index.html"
/usr/bin/time -p mkdir -p "$DIST_DIR"
/usr/bin/time -p cp "$PROJECT_DIR/index.html" "$DIST_DIR/index.html"
/usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR"
/usr/bin/time -p node -e '
const fs = require("fs");
const project = fs.realpathSync(process.env.PROJECT_DIR);
const directory = fs.realpathSync(process.env.DIST_DIR);
fs.writeFileSync(process.env.OPENCODE_WEB_DIR + "/deployment-output.json", JSON.stringify({ project, directory }));
'

# Dependency-free static deployment: serve the built output in the foreground.
/usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$DIST_DIR"
