# Mainsail

Installs the [Mainsail](https://docs.mainsail.xyz/) web interface as a second frontend
alongside Fluidd, on a port you choose.

## What it does

- Serves Mainsail v2.19.0.
- Runs on port 81 by default, so Fluidd stays on port 80.
- Set the port to 80 to make Mainsail primary; Fluidd then moves to 81 automatically. Move
  Mainsail off 80 again and Fluidd goes back to it: whichever interface is set to 80 holds it,
  the other one is on 81.
- UI plugins: add-ons that other Bespok3d plugins put into Mainsail. They are listed under
  **Settings > UI plugins**, where each one can be turned off.

This version is built with switchboard, the piece that loads UI plugins. The Bespok3d changes the
earlier versions carried come back as UI plugins. This plugin's own UI plugin hides the unused tool
buttons; the Spoolman helper plugin brings the Spoolman buttons and the lane weight box rule.
Mainsail's own spool picker reads Spoolman again each time it opens, so it needs no UI plugin. The
lane bar, the spool bars and multi colour spools come back in coming versions.

## Configuration

- **Mainsail port** (default `81`): the port Mainsail listens on.
- **Hide unused tool buttons** (default `off`): on, the Extruder panel shows one button per lane the
  printer actually has, instead of all 32 the firmware keeps room for. Reload the page after
  changing this.

## Access

`http://<printer-ip>:81/` (or `:80` if you made it primary).

## Notes

- Snapmaker U1.
- Use it instead of, or alongside, the **Fluidd** plugin; both can run at once on different
  ports.
