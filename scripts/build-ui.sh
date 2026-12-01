#!/usr/bin/env bash
# SPDX-FileCopyrightText: Copyright (C) 2026 unlucio and the Bespok3d contributors
# SPDX-License-Identifier: GPL-3.0-only
# Build the Mainsail this plugin ships: switchboard's build of the pinned Mainsail release, from the
# switchboard release pinned in mainsail/VERSION, put in mainsail/files/html with its build stamp.
# The result is committed, so packing the plugin never needs a build.
#
#   scripts/build-ui.sh
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=/dev/null
. "$REPO_ROOT/scripts/build-stamp.sh"

UI=mainsail
VERSION_FILE="$REPO_ROOT/mainsail/VERSION"
UI_DIR="$REPO_ROOT/mainsail/files/html"
# shellcheck source=/dev/null
. "$VERSION_FILE"

WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/mainsail-build-ui.XXXXXX")"
trap 'rm -rf "${WORK_DIR:?}"' EXIT
SWITCHBOARD_DIR="$WORK_DIR/switchboard"

# A tag can be moved, so the clone is refused unless it is the commit VERSION pins.
clone_switchboard() {
    local cloned_commit
    git -c advice.detachedHead=false clone --quiet --depth 1 --branch "v$SWITCHBOARD_VERSION" \
        "$SWITCHBOARD_REPO" "$SWITCHBOARD_DIR" || return 1
    cloned_commit="$(git -C "$SWITCHBOARD_DIR" rev-parse HEAD)"
    if [ "$cloned_commit" != "$SWITCHBOARD_SHA" ]; then
        echo "switchboard v$SWITCHBOARD_VERSION is now $cloned_commit, not the pinned $SWITCHBOARD_SHA." >&2
        return 1
    fi
}

# Switchboard builds the Mainsail release its own UPSTREAM file names; it has to be the one VERSION
# says this plugin ships.
check_mainsail_release() {
    local switchboard_release
    switchboard_release="$(awk -v ui="$UI" '$1 == ui { print $3; exit }' "$SWITCHBOARD_DIR/UPSTREAM")"
    if [ "$switchboard_release" != "$MAINSAIL_VERSION" ]; then
        echo "switchboard v$SWITCHBOARD_VERSION builds Mainsail $switchboard_release, VERSION pins $MAINSAIL_VERSION." >&2
        return 1
    fi
}

echo "Cloning switchboard v$SWITCHBOARD_VERSION"
clone_switchboard
check_mainsail_release
"$SWITCHBOARD_DIR/scripts/build.sh" "$UI"
rm -rf "${UI_DIR:?}"
cp -R "$SWITCHBOARD_DIR/dist/$UI" "$UI_DIR"
expected_build_stamp "$VERSION_FILE" "$UI_DIR" > "$UI_DIR/$BUILD_STAMP_NAME"
echo "Built ${UI_DIR#"$REPO_ROOT"/}"
