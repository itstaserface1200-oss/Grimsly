# GRIMSLY v2.3 Beta — ACID BASS + Drum Pad Shaper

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
