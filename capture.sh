#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory outside the source tree}"
: "${RUNTIME_DIR:?RUNTIME_DIR must point to the worker runtime}"

export CAPTURE_URL CAPTURE_DIR

/usr/bin/time -p node --input-type=module -e '
const url = new URL(process.env.CAPTURE_URL);
if (!["http:", "https:"].includes(url.protocol)) throw new Error("CAPTURE_URL must use HTTP or HTTPS");
'
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p test -f "$PROJECT_DIR/index.html"

CAPTURE_REAL_DIR="$(/usr/bin/time -p realpath "$CAPTURE_DIR")"
case "$CAPTURE_REAL_DIR/" in
  "$PROJECT_DIR"/*|"$PROJECT_DIR")
    echo "CAPTURE_DIR must remain outside the source and built project directory" >&2
    exit 1
    ;; 
esac

# The runtime capture script closes its Chromium browser in its finally block.
/usr/bin/time -p node "${RUNTIME_DIR}/scripts/default-capture.mjs"
