# Browser tests (Playwright, Chromium at iPad size; phone*.cjs at iPhone size)

```bash
python3 -m http.server 8765 &            # from the repo root
FX=/tmp/fx; OUT=/tmp/shots; mkdir -p $OUT
tests/browser/make-fixtures.sh $FX
node tests/browser/e2e.cjs $FX $OUT            # songs, tracks, timestamps, rehearsal, voice (simulated), speed, score mark-up, summary
node tests/browser/parts.cjs $FX $OUT          # my parts, part filtering, new-rehearsal part choice
node tests/browser/scoretimes-e2e.cjs $FX $OUT # reading times printed on a score
node tests/browser/scoretimes-parts.cjs $FX $OUT # "0:01 | S2 0:03" labels: full mix vs Soprano 2 times
node tests/browser/scorestrip.cjs $FX $OUT     # score in rehearsal: slim strip, bottom player hidden, tap to hide, keyboard voice
node tests/browser/addsong.cjs $OUT            # adding a song to a running rehearsal
node tests/browser/touch.cjs $FX/score.pdf $OUT/touch.png  # finger drawing on the score
node tests/browser/voicefb.cjs $FX $OUT       # Speak falls back to keyboard dictation; never stuck
node tests/browser/session.cjs                 # sound mode is not re-applied on every play (volume reset)
node tests/browser/settle.cjs $FX              # voice command: silent warm-up, pause, track; buttons/Stop during warm-up; repeats
node tests/browser/pitch.cjs $OUT              # piano keyboard, saved starting notes, "starting note" command
node tests/browser/update.cjs $OUT/update.png  # "Tap to update" banner
node tests/browser/twotracks.cjs $FX $OUT      # Help switch "Play two tracks together": pair plays, speed, Back 5s, Stop, typed + voice, Nothing, switch off
node tests/browser/phone.cjs $FX $OUT          # PHONE app (phone/) at iPhone size: add song, score times, play, speed, notes, sideways, backup, iPad restore
node tests/browser/phone-offline.cjs           # PHONE app works offline (its own service worker, /phone/ scope)
```

Each prints what it saw and `errors: none` / `ERRORS: none` when clean. Screenshots go to $OUT.
Chromium only: iPad Safari behaviour (Pencil, audio routing, speech) must be checked on Carol's iPad.
