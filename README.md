# SDR in the browser (RTL-SDR over WebUSB)

Scan, listen to and record radio signals with an RTL-SDR dongle plugged into **your own computer**.
Everything runs in the page (WebAssembly + WebUSB); the radio signal stays on your computer.

The page fetches from outside only what a tool you use needs: satellite orbits (celestrak.org) to work out passes, and map
pictures (tile.openstreetmap.org) to show a map. Space weather (NOAA), balloon stations (SondeHub), tower positions
(OpenCellID or beaconDB, by the numbers of the towers heard) and phone alerts (ntfy) are used only if you switch them on.
One separate page, `share.html`, sends the radio signal to another computer that you choose, through a relay
(turn.0docker.com) if the two cannot reach each other directly.

**Use it:** https://baditaflorin.github.io/sdr-fusion-web/

* Chrome or Edge on a computer (WebUSB is not in Firefox or Safari).
* Plug in the dongle, press *Connect RTL-SDR (USB)* and pick it in the browser dialog.
* Close other programs that use the dongle (rtl_tcp, SDR apps, other tabs).
* Windows: the dongle needs the WinUSB driver (Zadig). Linux: a udev rule.
* Recordings stay in the tab's memory; download what you want to keep.

Receive-only. This repository holds only the compiled site (built from source revision `ef70a8d`).
