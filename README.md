# Work Alerts for MemoMind One

Glanceable work alerts on MemoMind One glasses. Approve, snooze, or skip with the glasses button. Your hands stay free and your phone stays in your pocket.

![Glasses view](docs/glasses.png)

## Why

I work in purchasing at an auto parts maker. I also write my own Python automation for daily work: ERP transaction scripts, invoice and shipment checks, and a bridge that posts task results and approval requests to a Teams channel. Those requests arrive while I'm on the shop floor or in a supplier meeting, and stopping to unlock my phone breaks the flow.

This plugin is the first step toward reading and answering those requests on the glasses.

## What it does (v0.1)

- Shows the current alert on the glasses: type, position in the queue, title, and detail.
- Glasses button: **click** approves, **double click** snoozes, **hold** moves to the next alert.
- The phone page shows the same queue with Approve, Snooze, and Next buttons, a form to add alerts, and a decision log.
- The queue and log are kept in plugin storage, so they survive a reload.
- If the glasses disconnect, the phone controls keep working. The glasses view is redrawn when they reconnect.

All alert data here is demo data. No company systems are connected.

![Plugin Studio](docs/studio.png)

## Design

| Part | Where |
| --- | --- |
| Queue logic: decide, next, add, restore, glasses layout | `alerts.js`. No Bridge calls, so it is unit-tested with `node --test` |
| Bridge wiring: display, button events, storage, connection | `plugin.js` |
| Phone UI | `index.html`, `style.css` |

- Delivery mode: a Web plugin with the existing **GM Web Bridge** (`com.gm.example.web-bridge`). The glasses side needs no custom GMP.
- Glasses layout: three text boxes on the 600×350 display. Glasses updates are serialized, so a fast double input never mixes two states on screen.
- Permissions: `storage` and `display` are required. `device.events` (`button`, `connection`) is optional. Without it, the phone buttons still work.

## Run it

1. Get the official toolkit: [memomind-open/plugin-open-platform](https://github.com/memomind-open/plugin-open-platform).
2. Copy this folder to `PhoneSDK/examples/work-alerts/`.
3. Copy the SDK bundle from the toolkit. It is not redistributed in this repository.
   ```sh
   mkdir -p PhoneSDK/examples/work-alerts/vendor
   cp PhoneSDK/examples/permission-debug/vendor/gm-plugin-web-sdk.esm.js PhoneSDK/examples/work-alerts/vendor/
   ```
4. Preview it in Browser Studio. Grant the permissions in the dialog, then use the Single, Double, and Long buttons under the virtual display.
   ```sh
   cd PhoneSDK
   node tools/run-browser-studio.mjs --plugin examples/work-alerts
   ```
5. Run the tests and build the package.
   ```sh
   node --test examples/work-alerts/alerts.test.mjs
   node tools/build-mmpkg.mjs examples/work-alerts dist/work-alerts-0.1.0.mmpkg
   ```

## Status

- Verified: unit tests (7/7) and Browser Studio, including the virtual display, button events, and storage.
- Not yet verified: physical MemoMind One glasses. I will check readability, button feel, and reconnect behavior on the device.

## Roadmap

1. Pull alerts from my own automation over HTTPS (`network` permission) and send each decision back.
2. Voice lookup: say a part number and see price, lead time, and stock.
3. Push the action items from a meeting summary into my task log.
