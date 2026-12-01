# Mainsail

Installs the [Mainsail](https://docs.mainsail.xyz/) web interface as a second frontend
alongside Fluidd, on a port you choose.

## What it does

- Serves Mainsail v2.19.0.
- Runs on port 81 by default, so Fluidd stays on port 80.
- Set the port to 80 to make Mainsail primary; Fluidd then moves to 81 automatically. Move
  Mainsail off 80 again and Fluidd goes back to it: whichever interface is set to 80 holds it,
  the other one is on 81.
- Snap-ins: add-ons that other Bespok3d plugins put into Mainsail. They are listed under
  **Settings > Snap-ins**, where each one can be turned off.

This version is built with switchboard, the piece that loads snap-ins. The Bespok3d changes the
earlier versions carried (the AFC dialogs and lane bar, the spool bars, multi colour spools, the tool
button rule) are not in it; they come back as snap-ins in coming versions.

## Configuration

- **Mainsail port** (default `81`): the port Mainsail listens on.
- **Hide unused tool buttons** (default `off`): kept for the coming tool button snap-in; it changes
  nothing in this version.

## Access

`http://<printer-ip>:81/` (or `:80` if you made it primary).

## Notes

- Snapmaker U1.
- Use it instead of, or alongside, the **Fluidd** plugin; both can run at once on different
  ports.
