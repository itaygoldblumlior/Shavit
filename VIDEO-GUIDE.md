# Shavit videos: how every video is made

Itay's rule (8 Dec 2026): **every Shavit video is made like the overview video** (`video/overview/`).
That one was built from the 10 lessons of a reference video Itay sent. This file is the process, the style guide and the scoring. Follow all of it.

## The process

1. **Storyboard first, then wait.** Write the storyboard (table: shot, time, on screen, motion, sound) and get Itay's yes before rendering anything. Nothing is rendered without approval.
2. **Real materials only.**
   - Real Shavit screens captured from the real app with **demo data**. Never Itay's own workouts, photos or face.
   - The real logo (the hand-drawn face) and the real flame (`flame.js`).
3. **Build with the overview's tools.** Copy `video/overview/` to `video/<name>/`. Capture app states with its `capture.spec.js` (copy it into `e2e/` to run, then delete the copy). Animate with its `make.mjs` (`renderAt(t)`, one encoded file per shot, joined with the concat demuxer).
4. **Look before the full render.** Draw full-size stills at the busiest moments (`node make.mjs stills 4.6 8.2 …`) and fix what's off first.
5. **Score every draft, harshly.** Concept, Motion, Look, Rhythm, Sound, Polish, each out of 10.
   - Watch it at 4–6 frames per second (a contact sheet) to score it.
   - Fix anything below 8 and render again.
   - Only send it when every score is 8 or more, and show Itay the scores.
6. **Change only what was asked.** When Itay asks for a change, lock every other shot.
7. **Sound** (Itay, 8 Dec 2026):
   - **Default: no sound in the file.** Cut to a 120 BPM grid; Itay adds a trending sound in TikTok or Instagram when he posts (Buffer reminder mode).
   - **Special videos** (like the overview): Itay sends music and sound effects he downloaded (Pixabay, Mixkit). The cloud computer can't reach those sites. Mix them in last and cut to the track's real BPM. Never synthesized sound.
8. **Be honest.** Label what was checked (**verified**, and how) and what wasn't (**not verified**), as CLAUDE.md says.

## Style guide

**Format**

- 1080×1920 (9:16), 30 fps, English. About 20–25 s unless Itay says otherwise.
- H.264, CRF 17, preset veryfast.

**Looks: rotate through the app's three themes** (Itay, 8 Dec 2026)

- Mon = Midnight, Wed = Paper, Fri = Night.
- The whole video, ending included, stays in its look. The overview is Midnight.
- Values come from `public/themes.css`, where each theme maps the same `--c-*` tokens:

|                                | Midnight  | Paper     | Night     |
| ------------------------------ | --------- | --------- | --------- |
| Background                     | `#0c1526` | `#efe7d6` | `#08090a` |
| Panels                         | `#152239` | `#fffaf0` | `#17191d` |
| Text                           | `#edf2fc` | `#8f3511` | `#eaff9e` |
| Quiet text                     | `#91a2bd` | `#6b6457` | `#9a9ea6` |
| Accent (one word per headline) | `#86b9ff` | `#b9481a` | `#d4ff3a` |
| Done ✓                         | `#6cd7ba` | `#b9481a` | `#d4ff3a` |

- Capture the app in the same look as the video (pick the theme in More → Look before capturing).
- The fire keeps its own colours (`#ff9a3c` / `#ffd36a`) in every look.
- No neon glow, no glowing phone in a dark room, no purple gradients.

**Type**

- Big words: Gelasio 600 (matches Georgia, the app's title font), about 58 px at 540 px wide.
- Small labels: Inter 800, uppercase, letter-spaced, accent blue.
- Words land on the beat, one at a time.

**Motion**

- **The camera always moves:** drift plus a push-in per shot, never a frozen frame.
- **Morph, never dissolve:** one shape becomes the next. For example, the face becomes the "8" circle, the card becomes the week row, and the last ✓ becomes the spark that lights the fire.
- **Cut on the beat:** at 120 BPM, a beat is 0.5 s. A new thing every 1–2 beats, and no shot longer than 4 s.
- **One hero moment.** Everything builds to it, with a camera punch-in. In the overview it's the fire.
- **Animated things are really animated.** The fire is drawn fresh every frame (it flickers, sways and throws embers), not an icon that moves around.

**Ending: always the overview's ending** (Itay, 8 Dec 2026)

- A closing line in the headline font, about 1.5 s. The overview uses "Your week, your way."; another video can use its own short line.
- Then the Shavit face draws itself, then "shavit." (serif), then "Coming soon to iPhone · @shavitapp".
- About 3 s in all, in the video's look.
- This replaces the old end card ("Your cool friend, every day." / shavitcoolfriend.com).

**Layout**

- Headline at the top, a small label under it, the app card in the middle.
- Nothing important within 60 px of the bottom, where TikTok and Reels put their buttons.

## The overview video

- Storyboard and style guide doc: "Shavit overview video: style guide + storyboard" (Claude Docs).
- Shots:
  1. The face draws itself.
  2. "Your week, on one screen."
  3. The face becomes the "8" and opens into Today, then hold-and-drag.
  4. Pick a plan (free-day chips).
  5. Log every set + How to.
  6. Lift it. Run it.
  7. Keep the fire (hero).
  8. "Your week, your way." + logo + "Coming soon to iPhone · @shavitapp".
- Rebuild it: copy `video/overview/capture.spec.js` into `e2e/` and run it with Playwright, delete the copy, then run `node video/overview/make.mjs render`.

## The video agent (scheduled task)

The agent runs while Itay is away, so it **only writes storyboards** and saves them as drafts for Itay to approve. It doesn't render. After Itay approves, a session with him renders following this guide.
