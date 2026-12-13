# ALSAKAKER — Wobble Works

**Little legends. Big wobbles.** An English-language, flat-cartoon physics puzzle platformer starring Layla and Layali. Built for keyboards and touch screens, with original levels, articulated characters and locally bundled music.

## Run locally

No package install, bundler or backend is required. Serve this folder over HTTP:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Double-clicking `index.html` as a `file://` URL is not supported by browser ES modules. Audio starts after a player interaction, following mobile browser restrictions.

## The adventure

There are **24 distinct courses** across Palm Yard, Tinker Town and Cloud Carnival. They introduce and combine pushable/pullable crates, carts with physical wheels and trays, weight-sensitive buttons, linked gates, levers, rope swings and climbing, flexible chain bridges, seesaws, springs, fans, moving platforms, counterweight lifts and timed hazards.

The character consists of ten physical bodies joined with constraints. Active posture assistance makes the puppet controllable while its head, limbs, momentum and collisions remain simulated. Ropes start ready on a peg and become dynamic when grabbed. Checkpoints restore the puzzle's object positions and mechanism state after a comic fall. There are unlimited retries, no damage imagery and no lives to buy.

Each level awards one star for finishing, one for collecting all three sugar stars, and one for a clean run without a checkpoint retry. Finish a course to unlock the next. Both sisters have the same abilities; switching changes the character's look. Progress, best times and settings are stored in this browser only.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move / lean | A / D or left / right | Left / right buttons |
| Jump / release a rope with a boost | Space; W / up when not hanging | JUMP |
| Grab / release a crate, cart or rope; use a nearby lever | E | GRAB / LET GO / USE |
| Climb while hanging | W / S or up / down | Contextual UP / DOWN buttons |
| Switch sisters | Q | Sister portrait |
| Restart the whole level | R | Pause → Restart level |
| Return to a checkpoint | Pause → Retry checkpoint | Same |
| Pause | P / Escape | Pause button |

The game pauses when it loses focus. Portrait and landscape layouts are supported; landscape provides a wider course view. The Help panel includes optional reduced effects, and sound can be muted from the top bar. Hints are available on demand. There is no time limit.

## Upload / GitHub Pages

For a game portal, zip the **contents** of `dist` with `index.html` at the ZIP root. Keep the `assets`, `audio` and `vendor` folders. The separately supplied HTML5 ZIP is already arranged this way. Portals may require their own SDK or review; this game does not contain an ad or portal SDK.

For GitHub Pages, publish `dist` using a Pages workflow, or copy its contents to a repository root and select that root in Pages settings. The separately supplied GitHub ZIP uses a flat, root-ready layout and includes the source, tests, art notes and music credits. Do not upload the ZIP itself as the only repository file; extract it first.

## Development and checks

```sh
npm test
npm run check
```

Node.js 20+ is sufficient. The pinned Matter.js 0.20.0 engine is vendored locally, with an ESM wrapper and the original MIT license. No runtime CDN is used. `levels.js` contains the original layouts; `game.js` contains the fixed-step simulation; `render.js` draws the world and connected character parts; `main.js` handles menus, controls and local persistence.

The test suite validates every level's supported flags and unburied stars, stable spawns in all 24 courses, character movement/jumping, real grab constraints, weighted and multi-switch gates, lift carrying, counterweights, springs, fans, bridge deformation, checkpoint restoration, pause, repeated progression and save bounds. Nine representative courses are completed by input-driven simulation, including a complete rope-swing route. Component fixtures isolate the remaining mechanical systems; they are not claims of full automated completion of every course.

Browser review covered desktop, 390×844 and 360×740 portrait, 844×390 landscape, input, sister selection, pause/resume, map tabs and locks, level briefing, hints, completion rewards, returning home, and visible music attribution. An isolated first-course input fixture was used for result-flow QA and removed from release. A rotation camera issue observed in QA was corrected and covered by a paused-rotation camera unit test. The final browser recheck was blocked by the preview browser’s URL security policy, so that last visual recheck remains unverified. Earlier portrait/landscape reviews completed successfully. Physical iOS/Android hardware and every game portal have not been tested.

The reference game's live page reported missing WebGL in the review browser. Its published descriptions and available visual references informed the broad ragdoll-puzzle direction. These are original levels and assets; exact physics, layouts or difficulty parity with Plonky has not been established. This game renders with Canvas 2D and does not require WebGL.

## Music, art and privacy

The three Kevin MacLeod recordings are **CC BY 4.0**, not public-domain audio. Their required attribution is visible in Music & Credits and bundled in `AUDIO-CREDITS.md` and `audio/ATTRIBUTION.txt`. Keep those credits when redistributing. The original synthesized effects are CC0. See the music documentation for source links and transcoding changes.

The character and cover artwork was created for this ALSAKAKER project, using its existing family character references. The studio identity and family likenesses remain controlled by the project owner. Art notes and atlas geometry are in `scripts/art-notes.md`. No Plonky source, art, level data or music is included. This game is not affiliated with Gametornado or Poki.

There are no accounts, ads, telemetry, network scoreboards or purchases. Game files and music are local assets. Local progress uses `alsakaker-wobble-works-v1`; clearing site data resets it. Native sharing, when available, is invoked only by the player's Share button.

For this flat GitHub export: upload all extracted contents to your repository root, then Settings → Pages → Deploy from a branch → main → / (root) → Save.
