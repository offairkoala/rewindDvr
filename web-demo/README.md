# DVR Test Drive

Open **index.html** to choose between the interactive **Phoenix DVR** and
**Rewind TV** demos. The launcher keeps both experiences inside one full-screen
test-drive view and lets you switch between them at any time.

- `Phoenix-TV-Demo.html` is the existing self-contained Phoenix simulator.
- `Rewind-TV-Demo.html` is the supplied Rewind TV interface.
- `index.html` is the main two-DVR landing page.

The demos can be opened directly as well. For the most reliable local experience,
serve this folder with any static web server; both also work when opened from disk
in modern browsers.

## Phoenix offline TV demo

Double-click **Phoenix-TV-Demo.html** to open it in Chrome, Edge, Firefox or Safari.
Copy that one file anywhere, including a USB drive; it contains the TV screens,
programme guide, fonts, logo and simulator. No install, web server or internet is
needed. Use the on-screen remote, keyboard, or click menu rows. The help below the
screen lists controls. Full-screen mode supports keyboard navigation.

The demo reuses `source/frontend/menu.html`, `guide.js` and `guide.css`. Sample
Australian channels and programmes exercise live TV, the guide, single/series
scheduling, grouped recordings, resume, deletion, standby, updates and timeshift
settings. Broadcast video is represented by an animated landscape marked as
simulated playback. Updates, network/device details, disk capacity and restart
are simulated; no device or service is contacted. All changes are in memory and
Reset demo restores the initial sample data. Series scheduling demonstrates the
selection and confirmation, without expanding future episodes. This is a UI demo,
not a hardware, tuner, recording, or storage validation tool.

To refresh the snapshot after TV screen changes, run `node build.cjs` here.
Only Node is required for rebuilding. The builder embeds the **DM Sans** fonts
(SIL Open Font License — free to embed and redistribute) from the `./fonts`
folder next to `build.cjs`, and the Phoenix logo from the preserved
`legacy/frontend` asset directory; the maintained runtime screens remain the
source of truth. The demo is separate from device/runtime packaging and does
not change either. The fonts are OFL (see `fonts/OFL.txt`); if the logo is not
your own artwork, confirm you may redistribute it before publishing the demo.

`simulator.js` implements the view contract locally; `tv-extras.html` adds the
sample playback scene and mouse navigation; `shell.html` supplies scaling and a
desktop remote. Both shell and TV document block network connections through
Content Security Policy. `node verify.cjs` checks the packaged screens and key
demo flows without external dependencies.
