# SDR in the browser (RTL-SDR over WebUSB)

Scan, listen to and record radio signals with an RTL-SDR dongle plugged into **your own computer**.
Everything runs in the page (WebAssembly + WebUSB); no data is sent anywhere.

**Use it:** https://baditaflorin.github.io/sdr-fusion-web/

* Chrome or Edge on a computer (WebUSB is not in Firefox or Safari).
* Plug in the dongle, press *Connect RTL-SDR (USB)* and pick it in the browser dialog.
* Close other programs that use the dongle (rtl_tcp, SDR apps, other tabs).
* Windows: the dongle needs the WinUSB driver (Zadig). Linux: a udev rule.
* Recordings stay in the tab's memory; download what you want to keep.

Receive-only. This repository holds only the compiled site (built from source revision `4e07adb`).
