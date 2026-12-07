// SPDX-FileCopyrightText: Copyright (C) 2026 unlucio and the Bespok3d contributors
// SPDX-License-Identifier: GPL-3.0-only
// Bespok3d's Mainsail ui-plugin against stand-ins for Mainsail's Extruder panel. Vue cannot mount
// in node, so each stand-in carries what the ui-plugin reads: its options, its extend, and the
// vnodes its render draws, shaped the way Vue 2.7 draws them. The ui-plugin is loaded the way the
// daemon places it, with the setting written in.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const TEMPLATE = readFileSync(new URL('../files/ui-modules/mainsail.mjs.tmpl', import.meta.url), 'utf8')
const SETTING_PLACEHOLDER = '$MAINSAIL_HIDE_VIRTUAL_TOOLS'
const PLACEHOLDER = /\$([A-Z][A-Z0-9_]*)/g

const FOUR_LANES = { extruder: {}, extruder1: {}, extruder2: {}, extruder3: {}, heater_bed: {} }
const PRINT_TOOLS = Array.from({ length: 32 }, (unused, toolNumber) => `T${toolNumber}`)
const PRINT_TOOL_MACROS = [...PRINT_TOOLS, ...PRINT_TOOLS.map(tool => `${tool}.10001`)]

async function uiPluginWithSetting (hideUnusedTools) {
  const placed = TEMPLATE.replace(SETTING_PLACEHOLDER, hideUnusedTools)
  const loaded = await import(`data:text/javascript,${encodeURIComponent(placed)}`)
  return loaded.default
}

function fakeComponent (options) {
  function FakeComponent () {}
  FakeComponent.options = options
  FakeComponent.extend = extension => fakeComponent({
    ...options,
    ...extension,
    computed: { ...options.computed, ...extension.computed }
  })
  return FakeComponent
}

function componentVnode (component, children) {
  return { tag: 'vue-component-1', componentOptions: { Ctor: component, children } }
}

function fakeApi (printer) {
  const patches = []
  return {
    patches,
    printer,
    vue: { extend: options => fakeComponent(options) },
    patchTile: (sharedName, patcher) => patches.push({ sharedName, patcher })
  }
}

function toolRows (toolMacros) {
  return fakeComponent({ computed: { rows: { get: () => [] }, toolchangeMacros: { get: () => toolMacros } } })
}

// The panel draws its tool rows and its settings menu inside Mainsail's own panel frame.
function mainsailExtruderPanel (ownToolRows, panelSettings) {
  return fakeComponent({
    computed: { toolchangeMacros: { get: () => PRINT_TOOL_MACROS } },
    render: () => componentVnode(fakeComponent({ name: 'Panel' }), [componentVnode(ownToolRows), componentVnode(panelSettings)])
  })
}

async function patchedPanel (printer, ownPanel) {
  const api = fakeApi(printer)
  ;(await uiPluginWithSetting('on')).onMount(api)
  return api.patches[0].patcher(ownPanel)
}

function drawnChildren (panel) {
  const tree = panel.options.render.call({ $options: panel.options }, () => null)
  return tree.componentOptions.children.map(child => child.componentOptions.Ctor)
}

function toolsShownBy (toolRowsComponent) {
  return toolRowsComponent.options.computed.toolchangeMacros.call({ $options: toolRowsComponent.options })
}

test('the setting off leaves the Extruder panel as Mainsail draws it', async () => {
  const api = fakeApi(FOUR_LANES)
  ;(await uiPluginWithSetting('off')).onMount(api)
  assert.deepEqual(api.patches, [])
})

test('the setting on patches the Extruder panel', async () => {
  const api = fakeApi(FOUR_LANES)
  ;(await uiPluginWithSetting('on')).onMount(api)
  assert.deepEqual(api.patches.map(patch => patch.sharedName), ['extruder'])
})

test('a printer with four lanes keeps the tool buttons T0 to T3 and drops the saved macros', async () => {
  const panel = await patchedPanel(FOUR_LANES, mainsailExtruderPanel(toolRows(PRINT_TOOL_MACROS), fakeComponent({})))
  const [keptToolRows] = drawnChildren(panel)
  assert.deepEqual(toolsShownBy(keptToolRows), ['T0', 'T1', 'T2', 'T3'])
})

test('a printer that reports no extruder keeps every tool button', async () => {
  const panel = await patchedPanel({ heater_bed: {} }, mainsailExtruderPanel(toolRows(PRINT_TOOL_MACROS), fakeComponent({})))
  const [keptToolRows] = drawnChildren(panel)
  assert.equal(toolsShownBy(keptToolRows).length, PRINT_TOOL_MACROS.length)
})

test('each redraw hands Vue the same tool rows copy', async () => {
  const panel = await patchedPanel(FOUR_LANES, mainsailExtruderPanel(toolRows(PRINT_TOOL_MACROS), fakeComponent({})))
  assert.equal(drawnChildren(panel)[0], drawnChildren(panel)[0])
})

test('the panel still draws its other parts as Mainsail made them', async () => {
  const panelSettings = fakeComponent({ computed: { showTools: { get: () => true } } })
  const ownToolRows = toolRows(PRINT_TOOL_MACROS)
  const panel = await patchedPanel(FOUR_LANES, mainsailExtruderPanel(ownToolRows, panelSettings))
  const [keptToolRows, drawnSettings] = drawnChildren(panel)
  assert.notEqual(keptToolRows, ownToolRows)
  assert.equal(drawnSettings, panelSettings)
})

test('an Extruder panel Mainsail passes as options is patched too', async () => {
  const panel = await patchedPanel(FOUR_LANES, mainsailExtruderPanel(toolRows(PRINT_TOOL_MACROS), fakeComponent({})).options)
  const [keptToolRows] = drawnChildren(panel)
  assert.deepEqual(toolsShownBy(keptToolRows), ['T0', 'T1', 'T2', 'T3'])
})

test('a Mainsail whose Extruder panel has no render fails the patch', async () => {
  await assert.rejects(patchedPanel(FOUR_LANES, fakeComponent({})), /no longer has a render/)
})

test('the setting is the only value the daemon writes into the ui-plugin', () => {
  const placeholders = [...TEMPLATE.matchAll(PLACEHOLDER)].map(match => match[0])
  assert.deepEqual(placeholders, [SETTING_PLACEHOLDER])
})

test('the ui-plugin names the oldest Switchboard it runs on', async () => {
  assert.equal((await uiPluginWithSetting('off')).minSwitchboardVersion, '0.1.0-pre.6')
})
