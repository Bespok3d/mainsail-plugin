#!/usr/bin/env bash
# SPDX-FileCopyrightText: Copyright (C) 2026 unlucio and the Bespok3d contributors
# SPDX-License-Identifier: GPL-3.0-only
# The gate's question: is the committed Mainsail the one scripts/build-ui.sh built from the pins in
# mainsail/VERSION, with no file changed since?
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=/dev/null
. "$REPO_ROOT/scripts/build-stamp.sh"

VERSION_FILE="$REPO_ROOT/mainsail/VERSION"
UI_DIR="$REPO_ROOT/mainsail/files/html"

if ! diff <(expected_build_stamp "$VERSION_FILE" "$UI_DIR") "$UI_DIR/$BUILD_STAMP_NAME"; then
    echo "mainsail/files/html does not match its build stamp: run scripts/build-ui.sh and commit the result." >&2
    exit 1
fi
