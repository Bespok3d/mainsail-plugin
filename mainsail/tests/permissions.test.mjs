// SPDX-FileCopyrightText: Copyright (C) 2026 unlucio and the Bespok3d contributors
// SPDX-License-Identifier: GPL-3.0-only
// The printer refuses a plugin whose permission list leaves out something its install does.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const MANIFEST = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'))
const KLIPPER_CONFIG_FOLDER = '$BESPOK3D_KLIPPER/'
const NEEDED_PERMISSIONS = ['klipper-config', 'managed-service', 'restart', 'ui-module']
const OWN_SERVICE_SCRIPT = 'sh $BESPOK3D_PLUGINS/mainsail/files/etc/init.d/s90mainsail '

function linksIntoKlipperConfig (link) {
  return link.to.startsWith(KLIPPER_CONFIG_FOLDER)
}

function runsOwnService (command) {
  return command.startsWith(OWN_SERVICE_SCRIPT)
}

test('the link into Klipper config is on the permission list', () => {
  assert.ok(MANIFEST.install.symlinks.some(linksIntoKlipperConfig))
  assert.ok(MANIFEST.permissions.includes('klipper-config'))
})

test('starting and stopping its own service is on the permission list', () => {
  assert.ok([...MANIFEST.install.start, ...MANIFEST.stop].some(runsOwnService))
  assert.ok(MANIFEST.permissions.includes('managed-service'))
})

test('the permission list holds only what the plugin does', () => {
  assert.deepEqual(MANIFEST.permissions, NEEDED_PERMISSIONS)
})
