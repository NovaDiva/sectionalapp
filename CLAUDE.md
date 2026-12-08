# Project notes for Claude

Sectional: an iPad web app for choir sectional leaders, built for Carol.
Live at https://novadiva.github.io/sectionalapp/ (GitHub Pages, served from branch
`claude/choir-sectional-app-wg6esg`, root folder; moved 12 Nov 2026 from the old hummingsong-novadiva address, whose organisation Carol has deleted). The repository is public, so never commit scores, tracks or personal data.

## Decisions Carol made (keep to these unless she changes them)
- Must stay simple for leaders with basic iPad skills: big buttons, plain words, few steps.
- Web app added to the home screen (PWA), not an App Store app. Plain HTML/CSS/JS, no build step.
- Each leader manages their own library on their own iPad (IndexedDB). No login, no server.
  Backup/restore in the Help tab is how a leader moves THEIR OWN setup to a new iPad.
- Handover (Carol, 11 Nov 2026): every leader starts with an EMPTY app and uploads/sets up their own songs,
  scores and tracks; each choir runs different songs. No shared starter pack / preloaded content.
  Android tablets (Chrome) should work but are untested; Help has iPad + Android install steps (v27).
  Printable leader handout (Claude Doc): https://claude.ai/artifact/NATF5UWzVxiJEBW7a8iNTg
- Timestamps are made in the app by tap-along (MARK button), with no AI. Each track has its own
  timestamps (part tracks don't share timing). Pasting a table from her "2027 Time Stamps" doc is
  also supported (the format comes from her choir-track-timestamps skill), and so is reading the times
  printed on her "with timestamps" score PDFs (js/scoretimes.js: margin labels + bar numbers + letters
  via PDF.js text). Printed times belong to one recording (usually the full mix). v29: labels can also carry a
  part track's own time, "0:01 | S2 0:03" (full mix | Soprano 2; tag = first letter + number of the part, T/M/L
  for Tops/Middles/Lowers): a track whose part has a tag gets its own times, others get the first (full-mix) time.
  v34 (Carol 7 Dec: "playing at a bar starts from the top each time"): score reading always sets bar 1 on the first
  label; if it finds no printed bar numbers, a track knows only bar 1 and timeForBar used to return that mark for
  ANY bar (= the top). Now timeForBar returns null when fewer than 2 bar numbers are known (exact match still works)
  and the app says so (timestamps.js noBarReply).
  v35 ROOT CAUSE found with her "Orange Coloured Sky revised choir score - with timestamps" PDF (8 Dec, not committed):
  that PDF stores EVERY character as its own text item, so bar "12" was read as "1" -> bars 1,3,6,9,1,1,1,2,...
  scoretimes.js joinDigits() joins digit items on the same line (|dy|<=1, same h, gap <= 0.8*h) keeping item order
  (the reader relies on it: first label = bar 1). Now reads 1,3,6,9,12,15,...,52, repeat 24..33, 56,61,64.
  Tracks whose times were read BEFORE v35 keep the wrong bars: re-read via ⏱ Timestamps -> 📄 Use times from the score.
  v36: Carol couldn't find "📄 Use times from the score" (it was at the bottom, under the marks list). When the song
  has a score, it is now a big button in its own card at the TOP of the Timestamps screen (bottom copy removed).
  Carol (8 Dec, after re-reading the score times on v36): "Running well now" -> bar playback CONFIRMED on her iPad.
- Rehearsal "🎵 Tracks" tab (v31; was "▶ Play", Carol tapped it thinking it played; internal key still 'play'): big track buttons (track names, choice stays per song), Start-from buttons
  (top / letters / bar box), big Speak/Stop/Again/Back 5s, a type box, then the chat log.
  The 🎤 voice button can be switched off in Help (Bluetooth speakers drop when the mic is used).
  If direct speech recognition is missing, refused or never starts (4 s), Speak switches to "keyboard voice":
  focus the type box + green tip to use the keyboard's dictation key; the command auto-runs 1.6 s after
  the text stops changing. listen() always settles (timeouts) so the button can't get stuck.
- Score viewer: ✏️ Mark up (pen, highlighter, typed notes, eraser, undo), saved in item.annotations
  as fractions of the page size; 🎵 Player toggles the player strip. v30 (Carol: "score almost full screen"):
  in rehearsal the score's player is ONE slim strip (track list, ▶ Top + letters + bar box scrolling sideways,
  Speak/Stop/Again/Back 5s, ⋯ More = speed, starting notes/keyboard, type box); the bottom mini player is hidden
  while it shows; tapping the music (not in Mark up) hides/shows the strip (tip toast the first 3 times).
  Score gets ~87% of the screen. Carol tested v30 on her iPad (17 Nov): "good". Next idea she may want: tap a printed time label on the score to play from it.
- Parts: the choir has Soprano 1, Soprano 2, Alto 1, Alto 2 (4-part) and Tops, Middles, Lowers (3-part).
  v32 (Carol, 3 Dec 2026, a revised score splits the middles): + Middle Upper, Middle Lower (defaults, after Middles).
  A saved parts list gets them once (flag localStorage 'partsAdded1'); removing them later sticks. "Mid" in a file
  name reads as "Middle". Score-label tags for two-word parts are the initials: MU, ML.
  v33 (Carol had two tracks both named "Middles"): when two tracks of a song share a name (checked over ALL the
  song's tracks, not only the visible ones), the track button shows the part on a small second line and the score
  strip list / toasts say "Middles · Middle Upper" (parts.js trackPartNote/trackLabel; iPad + phone).
  Each leader picks "my parts" (first-run card / Help), and only those tracks show, plus tracks for everyone
  (item.part = null: full mix, piano). Track part is guessed from the name and can be changed on the song page.
  Parts list is editable in Help and travels in backups; "my parts" stays per iPad (localStorage). See js/parts.js.
- Two tracks together (v37, Carol 8 Dec: a leader asked to play upper + lower of a split part at once; Carol chose
  "build it with an on/off switch in Help"). OFF by default (localStorage 'twoTracks'='1' when on, per iPad).
  player.js: a SECOND plain Audio element `partner` FOLLOWS the main one (events play/playing/pause/ended/seeked,
  ratechange, drift > 0.12 s pulled back max every 1.5 s); setPartner(main, item|null) / getPartner(). Started
  synchronously inside the same tap as the main track (playFrom/resume/toggle call partnerFollow), unlocked with a
  SILENT clip (never the real track) from the tap that chooses it and from the mic tap (only if a partner is set).
  During the voice warm-up (settling / silence) the partner stays paused, then starts with the track.
  With the setting off nothing touches the partner player (app only calls setPartner when on or to clear it).
  app.js: r.withFor[songId] = second track id; "Together with:" buttons under the track buttons (all the song's
  tracks, not only my parts; all prepared at load) + a white dashed select in the score strip. Song page and
  Timestamps screen clear the partner (one track). Phone app: same player.js copy, no UI (partner never set).
  Test: tests/browser/twotracks.cjs. NOT yet tried on Carol's iPad (two sounds at once + Bluetooth): ask her.
- Rehearsal record: notes (typed, or 🎤 Speak a note = keyboard dictation into the note box; no extra mic code).
  PARKED (v22, Carol): "✓ Covered" and "🔧 Fix next time" tabs are switched off via FEATURES in js/app.js;
  code + data kept; how to restore is in docs/PARKED-FEATURES.md. While parked, "fix: …" saves a note.
- Speed: slow down only (Normal, 90…50%), pitch preserved, remembered in localStorage; buttons in rehearsal,
  score player and Timestamps screen; voice "slower / half speed / speed 80 / normal speed". No speeding up.
- Look: Hummingsong brand (v21). Black header with icons/hummingsong-logo.png (Hummingsong Choirs, white text,
  made for black), teal #1b5a64 replaces the old purple, orange #c95a0c for MARK and the chosen speed, gold for
  flashes; app icon = the hummingbird on white. Colours taken from the logo (hummingsong.com.au not reachable here).
  Header layout CONFIRMED by Carol (v26, "perfect, keep that"): light page-colour strip at the top (--top-band =
  safe-area + 50px) behind the iPad status bar, then the black header with logo + title. Don't change it.
- Giving a note (v28, Carol chose: keyboard + saved starting notes, 2 octaves with ◀ ▶ shift, ~2 s per tap,
  clean tone not samples): js/pitch.js makes a piano-like WAV at A=440 (no files); player.playNote/playNotes use a
  SECOND plain Audio element (track stays loaded; a playing track is paused; never slowed; unlocked with the mic
  tap; after a voice command the same 0.5 s silence + 0.4 s pause warm-up). song.startNotes = { part: midi } set on
  the song page (🎹 Starting notes), shown in rehearsal as orange "▶ Part: A4" buttons + 🎹 Keyboard toggle;
  voice/typed "starting note", "give me the note", "lowers starting note" (commands.js 'startnote').
- Summary is shared with the iPad share sheet (email/WhatsApp).

## Working on it
- `npm test` runs the unit tests (command parser, spoken phrases, timestamps).
- Run locally with `python3 -m http.server`. Check flows in Playwright at iPad size (1024x1366).
- Bump `VERSION` in `sw.js` on every change to app files. The app compares it with the online copy
  and shows a "Tap to update" banner, so leaders never need to reopen the link (that makes a new, empty copy).
- iPad audio must start from a tap: keep `player.prepare()` before commands and `player.unlock()` on the mic tap.

## Status (v37, 8 Dec 2026) - WAITING for Carol's feedback after her next real rehearsal
Live: songs/scores/tracks; timestamps (tap-along MARK, paste table, read times printed on the score);
rehearsal (part choice, track buttons, start-from letters/bar, Speak/Stop/Again/Back 5s, speed 50-100%,
+ Add song mid-rehearsal); Notes tab with "Speak a note" (keyboard dictation); score viewer + mark-up
(Pencil confirmed working); parts + "my parts"; summary sharing; Hummingsong branding + confirmed header;
update banner; backup/restore; iPad + Android install steps in Help; v28 piano keyboard + saved starting notes. Covered / Fix next time are PARKED.

Carol's answers (17 Nov 2026): Speak works for several commands and the speaker volume stays right (v17 warm-up
is fine, leave SETTLE as is); Bluetooth speaker stays connected; starting note (v28) sounds good through the
speaker; score times (v29) and the score strip (v30) work on her iPad.
Still to check when Carol comes back:
1. (Low priority, Speak works anyway) Help -> Voice button card: "can listen directly" or "uses the keyboard's 🎤"?
   Also fine (17 Nov): slowed tracks incl. 50%; Speak a note via the keyboard mic.
2. Feedback from the test leader she is about to share the app with.
Phone version: see "Sectional Practice (phone/)" below. The iPad app was not changed for it.
Known/accepted: the orange mic dot stays on during playback after voice use (iPad behaviour).

How to work: check `git status`/`git log` first; read the lessons below before touching mic/audio code.
After every change: `npm test`, the browser flows in tests/browser/README.md (fixtures via make-fixtures.sh),
bump VERSION in sw.js, update this file, commit + push to claude/choir-sectional-app-wg6esg (GitHub Pages
publishes in ~1 min; check with the Actions "pages build and deployment" run). Tell Carol the new version
number she should see at the bottom of Help.

## Sectional Practice (phone/), started 17 Nov 2026 - practice-v9 (v2 new parts, v3 same-named tracks show their part, v4 bar message, v5 bar digits joined, v6 '⚙ Set up' in the header, v7 Set up moved to the top of the song screen, v8 iPad-style light top strip, v9 player copy with the unused two-tracks code), WAITING for Carol to try it on her iPhone
Address https://novadiva.github.io/sectionalapp/phone/ (folder in this repo, own home-screen icon "Practice").
Carol's answers (17 Nov): for leaders AND choir members; each person adds their own files (MP3s from Files;
no "leader sends a file" feature); no score viewing; timestamps only by reading the times printed on a
"with timestamps" score PDF (added on the set-up screen, read automatically for tracks without times; the PDF is
kept but not shown); name "Sectional Practice", same Hummingsong look; upright AND sideways.
Kept: track buttons, start from top/letter/bar, Back 5s / Play-Pause / Again / Stop, speed 50-100%, starting notes
+ one-octave keyboard (C-C, ◀ ▶), my parts + parts list, backup/restore (also restores an iPad "everything" backup;
rehearsals left out). Left out: score view + mark-up, MARK/paste timestamps, Speak/voice, notes/summary/past.
Screens: Songs (home, first-run "Which part do you sing?") -> song = practise screen -> ⚙ Set up (tracks, score
with times, starting notes) ; Help.
v6 (Carol 8 Dec: users didn't find the "⚙ Set up this song" button at the bottom, so couldn't manage a song):
white "⚙ Set up" button in the black header, plus "+ Save my starting note" link when no note is saved.
v7 (Carol 8 Dec, iPhone screenshot): the header button was half hidden by the iPhone's FADED status-bar area (on her
iPhone the page runs under the status bar and fades into the header, like the iPad before v26). So the button is now a
full-width "⚙ Set up this song / Add or change tracks, score, starting notes ›" card at the TOP of the song screen,
below the header (.setup-top); the header button and the bottom button were removed. Keep buttons out of the header.
v8 (Carol 8 Dec: "fix the header too, like the iPad"): phone --top-band = safe-area + 50px (same as the iPad's
confirmed v26 header): light page-colour strip behind the status bar and its fade, then the black header with Back +
title. Status bar style "default" and theme colour #f7f5f2 (as the iPad). Sideways (landscape, height <= 500px) the
strip is 0 + safe-area, since the iPhone hides the status bar there. CONFIRMED by Carol on her iPhone (8 Dec):
"v8 looks right". Keep this header layout and keep buttons out of the header. Switching track while playing carries on at the same place.
Code: phone/js/app.js (screens), phone/js/db.js (own IndexedDB 'sectional-practice'), phone/js/player.js = EXACT
copy of js/player.js (npm test fails if they differ: copy it over and bump both VERSIONs), phone/js/timestamps.js and
pitch.js re-export ../../js/ ; app.js also imports ../../js/parts.js, commands.js, scoretimes.js. CSS = ../css/app.css
+ phone/css/phone.css. SO: changing those shared iPad files changes the phone app too - run both apps' tests.
phone/sw.js: VERSION 'practice-vN' (bump on any phone change or shared-file change), scope /phone/, cache names
'practice-*'. Note: the iPad sw.js deletes every cache but its own on update; on a device with both apps in one
browser the phone cache refills on its next online open (home-screen icons have separate storage anyway).
localStorage keys myParts/choirParts/speed are shared by both apps in one browser (not between home-screen icons).
Tests: npm test (tests/phone.test.mjs), tests/browser/phone.cjs + phone-offline.cjs at 390x844 / 844x390 / 320.
User guide: docs/PHONE-GUIDE.md. Publishing = pushing to claude/choir-sectional-app-wg6esg (only with Carol's OK).
Still to check on Carol's iPhone: install from Safari, adding MP3s from Files, sound with the ring/silent switch
on silent, Bluetooth, letters from her real "with timestamps" PDF, slowed playback, starting note, sideways, backup.

Mic/audio history and LESSONS:
- v14: setSoundMode only assigns navigator.audioSession.type when it differs (re-applying it reset her
  Bluetooth speaker to full volume on every play).
- v16 BROKE on the iPad (muted warm-up): WebKit pauses a track that a page unmutes without a tap.
  NEVER use audio.muted for this.
- v17: after a VOICE command play 0.5 s of generated silence, pause 0.4 s, then the track from the start point
  (player.js SETTLE/startSettled); buttons/Stop during the warm-up go straight to the real track.
- v18 (audioSession flip after listening) and v19 (forcing the keyboard closed) did NOT clear the orange dot and
  v19 broke Speak -> v20 restored the app code exactly to v17 (878e743).
- LESSON: no speculative microphone/audio-session changes without a way to test on her iPad. Offer any such
  change as an opt-in setting she can switch back herself.
- Keyboard-voice fallback is only sticky if the iPad refuses/can't listen; a slow start (6 s) falls back once.

Version history: v37 'Play two tracks together' (Help switch, off by default; phone practice-v9 = player copy only); v36 'Use times from the score' moved to the top of the Timestamps screen; v35 bar numbers split into single digits are joined (phone practice-v5); v34 bar can't be found -> clear message instead of playing from the top (phone practice-v4); v33 same-named tracks show their part (phone practice-v3); v32 parts Middle Upper + Middle Lower (phone practice-v2); v31 rehearsal tab "▶ Play" renamed "🎵 Tracks"; v30 slim score player strip, tap score to hide it; v29 score labels with part times ("0:01 | S2 0:03"); v28 piano keyboard + starting notes; v27 Android steps in Help; v26 light top band above the black header (Carol: keep);
v25 header top padding; v24 black status strip (replaced by v26); v23 clearer Speak-a-note prompt;
v22 Speak a note + Covered/Fix parked; v21 Hummingsong branding; v20 voice restored to v17; v17 silent warm-up;
v13 keyboard-voice fallback; v12 speed; v11 add song mid-rehearsal; v10 score times; v9 rehearsal part choice;
v8 parts; v6/v7 Pencil drawing + fresh-file fetching; v5 big controls + mark-up.
Reminder for Carol: each Safari tab or Home Screen icon has its own separate storage; always use one icon.
