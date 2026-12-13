# Wobble Works — music, effects and licensing

## Background music actually included

This game includes three substantial recorded tracks by **Kevin MacLeod**, downloaded from the creator's own Incompetech site. The selection has a playful cartoon-comedy feel, but no audio was copied or extracted from Plonky, its trailer, or any other game.

These recordings are copyrighted and are provided **free under Creative Commons Attribution 4.0 International (CC BY 4.0)**. They are not CC0 and are not described as copyright-free. The creator's music FAQ explicitly explains credits placement in video games; the official CC BY 4.0 license permits redistribution and adaptation, including commercial use, subject to its terms.

- Creator's licensing page: https://incompetech.com/music/royalty-free/licenses/
- Creator's video-game credit guidance: https://incompetech.com/music/royalty-free/faq.html
- Official license: https://creativecommons.org/licenses/by/4.0/
- Legal text: https://creativecommons.org/licenses/by/4.0/legalcode.en

| World | Track | Creator | ISRC | Creator's source page |
| --- | --- | --- | --- | --- |
| 0 | Monkeys Spinning Monkeys | Kevin MacLeod | USUAN1400011 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400011 |
| 1 | Scheming Weasel (faster version) | Kevin MacLeod | USUAN1100085 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100085 |
| 2 | Sneaky Snitch | Kevin MacLeod | USUAN1100772 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100772 |

The exact source filenames and factual track details were checked against the creator's catalog at https://incompetech.com/music/royalty-free/pieces.json . Selected records are retained in `dist/audio/official-source-records.json`.

### Required visible in-game attribution

Keep the following credit information in the game's accessible Credits screen. A source-code file alone is insufficient for a player-facing credit. `MUSIC_CREDITS` in `dist/audio.js` provides ready-to-display text, and `WOBBLE_TRACKS` provides structured titles and links.

> "Monkeys Spinning Monkeys" Kevin MacLeod (incompetech.com)  
> Licensed under Creative Commons: By Attribution 4.0 License  
> https://creativecommons.org/licenses/by/4.0/  
> Source: https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400011

> "Scheming Weasel (faster version)" Kevin MacLeod (incompetech.com)  
> Licensed under Creative Commons: By Attribution 4.0 License  
> https://creativecommons.org/licenses/by/4.0/  
> Source: https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100085

> "Sneaky Snitch" Kevin MacLeod (incompetech.com)  
> Licensed under Creative Commons: By Attribution 4.0 License  
> https://creativecommons.org/licenses/by/4.0/  
> Source: https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100772

**Changes to all game copies:** loudness normalized to a common target; transcoded to mono 96 kbps, 32 kHz MP3; attached artwork omitted. No melody or arrangement was changed. Runtime volume/fades are applied and the full recording loops during play. These changes must remain identified with the credits. Do not imply that Kevin MacLeod endorses the game.

Official acquisition URLs:

- https://incompetech.com/music/royalty-free/mp3-royaltyfree/Monkeys%20Spinning%20Monkeys.mp3
- https://incompetech.com/music/royalty-free/mp3-royaltyfree/Scheming%20Weasel%20faster.mp3
- https://incompetech.com/music/royalty-free/mp3-royaltyfree/Sneaky%20Snitch.mp3

`dist/audio/manifest.json` records local file hashes, sizes, durations, attribution and modifications. `dist/audio/ATTRIBUTION.txt` carries the same credit information for source distributions. The three compressed game files total about 4.2 MB and contain approximately 5 minutes 51 seconds of recorded music.

## Original sound effects

The eleven procedural effects in `dist/audio.js` were originally synthesized for Wobble Works and are dedicated under **CC0 1.0 Universal**: https://creativecommons.org/publicdomain/zero/1.0/ . This CC0 notice applies only to the original effects; it does not override the CC BY 4.0 music license or grant rights to family portraits, names, fonts or other game artwork.

Effects: `jump`, `land`, `grab`, `release`, `checkpoint`, `lever`, `spring`, `hit`, `win`, `star`, `click`. Friendly aliases include `collect`, `take`, `drop`, `button`, `bounce`, `bonk`, `lose`, `correct`. Effects use short sine/triangle notes and locally generated filtered noise; no sampled voices or copyrighted game effects are included.

## Integration API

```js
import WobbleAudio, {WOBBLE_TRACKS, MUSIC_CREDITS} from './audio.js';
const audio = new WobbleAudio();
audio.setTheme(0); // World 0–2; safe before unlock.
audio.pause(false);
await audio.unlock(); // Must be initiated by a real pointer/keyboard gesture.
audio.play('grab');
audio.pause(true);
audio.pause(false);
audio.setMuted(true);
audio.stop();
```

Named and default `WobbleAudio` exports refer to the same class.

- `unlock()` creates/resumes one AudioContext and loads/decodes the selected local music file. It resumes the context before awaiting file loading, which is important for mobile browser gesture policy. It resolves false if the audio API or context is unavailable. The `musicError` property records an asset/decode failure while effects can still work.
- `setTheme(index)` is idempotent for the current world and accepts 0–2. The new world's file is fetched only from this game's own bundled `audio/` directory. A change fades the old track and starts the new one after decoding. No creator URL or other external service is called by the release.
- Music uses native AudioBufferSource looping, so there is **no background JavaScript music timer**. Only the selected decoded track is cached. An outgoing track can coexist briefly during a fade; earlier fading sources are canceled before another change.
- Pause and mute stop all music/effects, preserving the music position. Resume restarts at that position when the context is running. Call user-gesture `unlock()` when a browser has suspended the context.
- `stop()` stops and rewinds music/effects while retaining the instance for reuse. A subsequent `setTheme()` reactivates background music; call `pause(false)` too if it was paused. An explicit result effect can be played after stop without restarting music.
- `dispose()` is optional terminal cleanup: it aborts pending file loading, stops sources, drops buffers and closes the AudioContext. An instance cannot be unlocked after disposal.

## Verification and limits

All three bundled MP3 files were probed and fully decoded with FFmpeg without errors. Node syntax validation passed. Web Audio lifecycle mocks simulated three minutes per world (540 seconds total), same-theme calls, concurrent unlock, missing/suspended audio APIs, pause/resume offsets, mute/unmute, stop/restart and event-spam stress. Exactly one context was created and each world was fetched once in the normal lifecycle test. Pause/disposal left no source voices active. Effects have a 48-voice ceiling; normal mock event traffic peaked at fourteen effects. Native looping needs zero scheduler timers.

These checks do not replace listening on a physical phone. Device speaker response, volume and browser gesture policy still apply. The soundtrack selection was licensed from its creator; no external-download limitation remains in the shipped game.
