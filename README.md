# Marble Canyon

A physics puzzle game for the phone. Marbles wait in clay chutes at the top of a desert canyon. Draw ramps with your finger and tap them to nail them (one nail lets a line swing, two hold it still, lines with no nail fall and tumble; a nail on open sand is a peg), stretch rubber bands that marbles bounce off, place bumpers and aim them, then tap Play and watch the marbles roll, bounce and drop into the clay pots, ringing bells on the way. If they miss, their paths stay on the sand so you can nudge your track and try again.

There is no timer and no way to lose. Every canyon keeps your drawing as you go, so you can put the phone down mid-canyon and pick it up later.

## Canyons
- **Canyons**: 40 canyons in five areas: Sandstone Wash (ramps and bells), Cactus Flats (no drawing on cactus), Turquoise Springs (bumpers), Two Rivers (coloured marbles, each to its own pot) and Windmill Ridge (bell gates and windmills). Each canyon has three stars: fill every pot, ring every bell, and use less ink than the green mark.
- **Daily Canyon**: a new canyon every day, the same for everyone, with a day streak.
- **Workshop**: an open canyon where marbles keep coming. Draw track, add bells (higher bells ring higher notes), pots, bumpers and up to three chutes, and build your own marble machine. It keeps rolling while you build.

Draw, Bumper and Erase tools, Undo, Clear all, and Hint (shows a ramp that works). A first lesson with a pointing hand, and short tips the first time something new shows up. Results with stars, ink, runs, streaks and time, Copy CSV and Import. Five looks (Canyon, Dusk, Night, Sketchbook, High contrast), four marble looks (Glass, Cat's eye, Steel, Clay), shapes on coloured marbles so colour never matters alone, slow motion, desert guitar music, rolling sounds and effects. Works offline.

Play: https://mtyoung99.github.io/marble-canyon/ (Samsung Internet: ≡ > Add page to > Apps screen; Chrome: Add to Home screen)

Android app: https://github.com/mtyoung99/marble-canyon/releases/latest (download MarbleCanyon.apk on the phone and open it).

Everything here (name, canyons, art, sounds and music) is original to this game.

## How it's organised
```
index.html          page and styles
js/phys.js          the physics: marbles, track, loose falling lines, nails, rocks, pots, bells, bumpers, gates, windmills (fixed step, no DOM)
js/gen.js           the canyon maker: builds a canyon backwards from a hidden drawing that works (Daily Canyon)
js/levels.js        the 40 canyons, made once by tools/freeze.js
js/draw.js          drawing the canyon (canvas, no images)
js/app.js           screens, drawing, playing, the Workshop, autosave, results, sync when run as a Claude artifact
js/coach.js         lesson and tip text
js/settings.js      saved settings and helpers
js/sound.js         music, rolling sounds and effects (Web Audio, no sound files)
sw.js               offline support (bump CACHE with every update)
android/            the Android app: shows the web app from inside the APK
test/               node test/engine.test.js checks every canyon; ui.js plays the app in a headless phone (serve on :8810)
tools/              icons.js draws the icons; freeze.js re-makes the canyons from canyons.js (changes them!)
```
