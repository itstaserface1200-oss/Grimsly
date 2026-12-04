# Grimsly — sound library and free synth research (2026-10-30)

## Sound banks we can consider bundling

Selected **FreePats** banks explicitly list Creative Commons CC0 1.0, allowing reuse and redistribution; retain source manifest and review each downloaded archive and included notices before shipping.

| Family | Sound source | License | Notes |
|---|---|---|---|
| Bass | https://freepats.zenvoid.org/Synthesizer/synth-bass.html | CC0 1.0 (bank-specific) | Lately Bass (TX81Z-style), Synth Bass #1, SFZ WAV/SF2 options |
| Synth leads | https://freepats.zenvoid.org/Synthesizer/synth-lead.html | CC0 1.0 (bank-specific) | Bass & Lead, Fifths, Square, Calliope |
| Synth strings | https://freepats.zenvoid.org/Synthesizer/synth-strings.html | CC0 1.0 (bank-specific) | Synth Strings #1/#2 |
| Synth pad | https://freepats.zenvoid.org/Synthesizer/synth-pad.html | CC0 1.0 (bank-specific) | Choir Pad, Sweep Pad |
| Electronic drums | https://freepats.zenvoid.org/Percussion/electric-percussion.html | CC0 1.0 (bank-specific) | Synthesized analogue-inspired percussion, SFZ WAV |
| Electric bass guitar | https://freepats.zenvoid.org/ElectricGuitar/clean-electric-bass.html | CC0 1.0 (bank-specific) | Pick and finger-style bass |

Licensing overview: https://freepats.zenvoid.org/licenses.html . **Not bundled in v0.7**; links are provided inside the Sample Vault. SFZ/SF2 pitch zones and velocity layers require a future player; extracted audio can be imported manually now.

## Free synth engines for possible future integration

- **Surge XT** — https://surge-synthesizer.github.io/faq/ and https://github.com/surge-synthesizer/surge — GPL-3.0. Excellent hybrid synthesis reference and potential integration if licensing obligations fit. Its desktop VST/CLAP plugin cannot simply run inside an Android Web Audio PWA. Free sounds rendered into original user-created WAV recordings may have different rights from distributing plugin code.
- **Dexed** — https://github.com/asb2m10/dexed — GPL-3.0 plugin. Core `msfa` DX7-oriented engine remains Apache-2.0; review the exact subcomponent before porting. A bridge/port, not direct mobile VST embedding, is needed.
- **Tone.js** — https://github.com/Tonejs/Tone.js — MIT JavaScript/Web Audio synthesis framework for future modular upgrades. Currently Grimsly uses its own Web Audio code; Tone.js is a candidate, not embedded.
- **Vital** — https://github.com/mtytel/vital — source GPLv3, with commercial non-GPL licensing by arrangement. Official distribution terms **prohibit redistribution of its free-tier included presets and wavetables**. Do not bundle them without separate permission. https://vital.audio/eula/

## Future integration sequence

1. Keep mobile Web Audio oscillator presets original and CPU-aware, with separate patch saves and voice limits.
2. Add correct SFZ WAV/SF2 multisample instrument support; SFZ format reference https://sfzformat.com/ . Build velocity zoning/round robin/pitch assignment before claiming real orchestral sampled playback.
3. Add verified CC0 packs as opt-in downloadable content with attribution/source metadata and file integrity checks.
4. Consider compiled native synthesis modules for Android APK after establishing licensing, memory, latency, and CPU requirements. GPLv3 engines require compliance on distribution.

This is engineering/licensing research, not legal advice.

## Third-party plug-in development references (not redistributed in Grimsly)

- WAM 2.0 standard: https://www.webaudiomodules.com/docs/intro/ — free/open modular Web Audio format; third-party modules have their own licensing and CORS/HTTPS requirements.
- WAM examples: https://github.com/webaudiomodules/wam-examples — MIT-licensed example code; **not** automatically included or verified as Grimsly-compatible.
- SpessaSynth: https://github.com/spessasus/spessasynth_lib — Apache-2.0 soundfont engine alternative for future advanced SF2/SF3 support. This version of Grimsly uses its own basic SF2 PCM sampler instead.
