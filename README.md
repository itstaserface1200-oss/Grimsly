# GRIMSLY v2.4 Beta — ACID BASS + Accurate Sample Vault / Slicer

Standalone Android music studio. Separate beta app ID preserves the existing main installation.

## New bass instrument

- GRIM ACID 303-inspired preset: saw/square oscillator, filter envelope, accent, and glide
- Full amplifier ADSR and independent filter ADSR, cutoff, resonance and envelope depth
- Three oscillator sound mode plus clean sub channel, FM, saturation and formant controls
- Two per-voice LFOs, sine/triangle/square/saw, destination filter/pitch/amp, free or BPM-sync
- Bass-note ACCENT and SLIDE buttons in piano roll; note properties saved and included in copy/paste
- Imported bass sample blend retained from v2.1

## Drum kit updates (from v2.2)

- Each of 24 sample pads has independent ADSR, pitch, level, low-pass, and note gate
- Select a drum key / note in the piano roll to shape its assigned sound

## Important

303-*inspired* mode, not an exact Roland TB-303 circuit emulation. Slide uses pitch portamento across note triggers, not true single-oscillator analog legato. Audio remains Web Audio inside Capacitor.

Run `npm install` and `npm run verify`, then run the GitHub Android APK workflow.

## New in v2.4 — sample handling

- Imported audio auto-classified as ONE-SHOTS or LOOPS using names, ZIP folder hints, and audio onset patterns; manual HIT/LOOP override retained and saved in IndexedDB.
- Separate sample tabs, category filter, and quick search. Loops grouped as drum, bass, melodic, vocal, and other.
- ZIP bank imports batch updates and check sample storage persistence. Auto-fill kits use one-shots by default.
- A direct SLICE action on every loop loads the waveform and detects up to 24 transients, with stereo onset analysis, small zero-crossing adjustment and movable cut markers.
- Edited slice markers are stored with the source sample. Low-latency slice playback uses very short attack fades so drum transients retain punch.
- Sending detected cuts to the piano roll maps them to individual sample keys on the sampler track.

`npm run verify` checks source and the synthetic transient fixture. Browser interaction tests covered importing real 180 BPM Tramen break and a ZIP containing one-shots plus a loop. Native-device timing is still to be tested.
