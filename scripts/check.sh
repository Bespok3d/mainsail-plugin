#!/usr/bin/env bash
# SPDX-FileCopyrightText: Copyright (C) 2026 unlucio and the Bespok3d contributors
# SPDX-License-Identifier: GPL-3.0-only
# This plugin's own gate: it must pass from this repo's root, with no sibling repo cloned
# (the shared tooling comes from npm). This repo ships config, assets, shell and its own ui-plugin, so its gate is the
# shared detectors plus the ui-plugin's node tests.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# The shared gate helpers and the detectors that enforce a workspace-wide rule come from the
# @bespok3d/tooling dev dependency pinned in package.json. This is the only line that knows where they are.
B3D_TOOLING="${B3D_TOOLING:-$(cd "$REPO_ROOT" && npx --no-install b3d-tooling-path 2> /dev/null)}"
if [ ! -f "$B3D_TOOLING/gate-lib.sh" ]; then
    echo "The shared gate helpers are missing: @bespok3d/tooling is not installed." >&2
    echo "Run this once from the repo root, then try again:" >&2
    echo "  npm ci" >&2
    echo "See CONTRIBUTING.md for the full environment setup." >&2
    exit 1
fi

# shellcheck source=/dev/null
. "$B3D_TOOLING/gate-lib.sh"

cd "$REPO_ROOT" || exit 1

echo ""
echo "mainsail-plugin gate"

release_trigger_check "$REPO_ROOT"
manifest_origin_check "$REPO_ROOT"
workflow_pinning_check "$REPO_ROOT"
em_dash_check "$REPO_ROOT"
shellcheck_repo "$REPO_ROOT"
# The committed Mainsail is switchboard's build of the pins in mainsail/VERSION, untouched since.
run_check "Mainsail matches its build stamp" \
    bash "$REPO_ROOT/scripts/check-build-stamp.sh"

# Mainsail serves its own nginx site, so it must include the directory where every other plugin
# drops its web location. Without the line, a printer running Mainsail on port 80 answers the
# remote screen and every other plugin endpoint with the Mainsail index page instead.
nginx_site_serves_plugin_endpoints() {
    grep -Fq 'include /userdata/bespok3d/etc/nginx/locations/*.conf;' "$1"
}

mainsail_dir="$REPO_ROOT/mainsail"

# The shared shellcheck pass only sees names ending in .sh, and an init script the printer runs
# has no extension, so it is linted here by name.
run_check "shellcheck s90mainsail" \
    shellcheck --shell=sh "$mainsail_dir/files/etc/init.d/s90mainsail"
run_check "plugin endpoints" \
    nginx_site_serves_plugin_endpoints "$mainsail_dir/files/nginx/mainsail.conf"
# Only one interface can hold port 80. A printer that breaks the rule silently loses Fluidd or
# Mainsail, so the start script is run against a fake nginx tree in both site shapes.
run_check "port rule" \
    bash "$REPO_ROOT/scripts/test-port-rule.sh" "$mainsail_dir"

run_check "Bespok3d ui-plugin" node --test "$REPO_ROOT/mainsail/tests/ui-module.test.mjs"
run_check "permission list" node --test "$REPO_ROOT/mainsail/tests/permissions.test.mjs"
run_check "spool picker refresh" bash "$REPO_ROOT/scripts/test-spool-picker-refresh.sh" "$REPO_ROOT/mainsail"

gate_summary || exit 1
