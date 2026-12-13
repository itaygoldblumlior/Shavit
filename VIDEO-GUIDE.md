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
7. **Sound: Shavit's voice on every video** (Itay, 9 Dec 2026). See "Shavit's voice" below.
   - Every video has a voiceover by **Shavit**: calm, snaps once, back to calm (Itay, 13 Dec 2026). Every video ends with his calm "Shavit. ...Coming soon."
   - **Special videos** (like the overview): Itay may also send music and sound effects he downloaded (Pixabay, Mixkit). The cloud computer can't reach those sites. Never synthesized music.
8. **Publishing: automatic** (Itay, 11 Dec 2026).
   - Once Itay approves a finished video, its Buffer posts (TikTok and Instagram, 18:00 Israel time) use **automatic** publishing (`schedulingType: automatic`), not reminders. Buffer posts it by itself, and a post can't be taken back.
   - Only videos Itay has approved are scheduled. Nothing else is posted.
   - After the slot, check each post with `get_post`: `sent` with a link means it's live; `error` means it didn't post. Tell Itay right away and send him the file and caption to post by hand.
   - If Buffer says it "lost authorization", only Itay can fix it (reconnect the channel in Buffer).
9. **Be honest.** Label what was checked (**verified**, and how) and what wasn't (**not verified**), as CLAUDE.md says.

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
- About 3 s in all, in the video's look, with Shavit's calm "Shavit. ...Coming soon." over it (since 13 Dec 2026; it was a scream).
- This replaces the old end card ("Your cool friend, every day." / shavitcoolfriend.com).

**Shavit's voice** (Itay, 9 Dec 2026; changed 13 Dec 2026)

- **Who he is:** Shavit, a small, **calm**, dry guy who **talks straight to the viewer** ("Hey. You.") and **sells himself**: every line is about what he does for _you_, and it ends by making you want him on your phone ("Put me on your phone.", "You want this.", "Let me do this for you."). Most of the line is calm and flat (`[calm]`).
- **One dad joke per video** about calendars, the gym or the feature, told deadpan. **Only he laughs** (`[laughs]`), then a short silence, then he carries on as if nothing happened ("...nothing? Okay.", "...anyway.").
- **He snaps once**, at the hero moment, into a `[screaming]` outburst (swearing is fine, Itay's choice), then goes **straight back to calm**. He's funny because of the contrast. Itay, 13 Dec 2026.
- Example (Mon, reminders): `[calm] Hey. You. You forget stuff. It's fine. Put it in me once... I'll tell you forty-five minutes before. Every task. Why did the calendar get promoted? It had a lot of dates. [laughs] ...nothing? Okay. Seven pm, lifting day, still on the couch... [screaming] GET YO ASS TO THE GYM! [calm] ...see? I care. Put me on your phone.`
- **Never Itay's name** in a voiceover, and never anyone else's real voice. Shavit is an original, designed voice.
- **How it's made:** ElevenLabs, voice "shavit" (`VCOId0w2YVVY8F8rApp1`), model `eleven_v4`; tags like `[screaming]` work.
  - Write the line from the storyboard: one spoken beat per shot, calm, talking to the viewer, one dad joke with his lone `[laughs]`, the one snap on the hero moment and a calm beat right after it.
  - Generate it, and Itay downloads the takes and sends them (the cloud computer can't download ElevenLabs audio). Itay picks the take.
- **Fit the video to the voice, not the other way round:**
  - Find word gaps with `ffmpeg -af silencedetect=n=-35dB:d=0.1`.
  - Re-time each shot, tap and tick to land on its spoken word; the hero moment lands on the snap.
  - Say that caption timing is **not verified** by ear: the cloud computer can't listen.
- **The ending line:** `video/sound/shavit-coming-soon-calm.mp3` (`[calm] Shavit. ...Coming soon.`, 2.35 s: "Shavit." 0–0.69 s, a pause, "Coming soon." 1.29–1.95 s; Itay's take, 13 Dec 2026). It starts about 0.6 s after the closing line appears, under the logo. The old scream (`video/sound/shavit-coming-soon.mp3`) stays in the repo for videos already made; don't use it in new ones.
- **Mix:** `amix=normalize=0`, the ending line placed with `adelay`, then `loudnorm=I=-14:TP=-1.5:LRA=11`. AAC 192k, 48 kHz.
- **Not verified:** whether the ElevenLabs free plan allows commercial use of this audio. Check before paid ads or the App Store preview.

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

The agent runs while Itay is away, so it **only writes storyboards** and saves them as drafts for Itay to approve. It doesn't render. Each storyboard includes Shavit's voiceover line (calm, talking to the viewer, one dad joke he alone laughs at, one `[screaming]` snap on the hero moment) for Itay to generate. After Itay approves, a session with him renders following this guide.
