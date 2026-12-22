# Kinevo launch film: storyboard v2

**One idea:** *say the edit, watch it cut.*
Every shot is built from Kinevo's own visual language: clips, tracks, the red playhead and the beat grid. The playhead is the camera. Every transition is the playhead sweeping, cutting or snapping, so the whole film feels like it is being edited in front of you.

## What went wrong last time

| Problem | Fix |
|---|---|
| Screenshots of the app sliding around | **No screenshots.** Every piece of interface is rebuilt as animated vector graphics in Kinevo's real layout and colours. It's simplified and enlarged so it reads on a phone, and every part of it moves. |
| Scenes were slides: text appears, picture appears, next | Every shot has **one action** you watch happen: clips fly and snap, cuts slide onto beats, a look sweeps across a frame. |
| A "drum kit" made from clicks and shutters, with no music | **A real music track** edited to its beat. Sound effects sit on top as accents, not as the music. |
| No hook in the first second | It opens on a cold open with one blinking cursor and a typed prompt. Enter is the drop. |

## Rules for every frame

- **Tempo:** 120 BPM. A beat is 0.5 s and a bar is 2 s. Cuts land on downbeats, and small accents land between them.
- **Motion:**
  - Fast, decisive entrances (expo ease-out, about 250 ms).
  - Clips snap in with a small spring overshoot.
  - Whips get motion blur.
  - The camera never stops: a slow push or drift in every shot, plus parallax between 3 depth layers.
- **Type:** Sofia Sans Extra Condensed 900, lowercase, with one red accent word per line. Words land on beats, never fade in lazily.
- **Colour:** Kinevo's app greys (#0f0f0f to #363636), blue #266cd6, Gemini purple #be98ff, clip blue #4c5c9e, title pink #924882, audio green #247058 and #7ed4b4, red #D7192F, cream #FFF4E2, and yellow #FBDD04 from the new logo.
- **Footage:** only real ride footage and real Kinevo exports, and only inside frames: clips, the phone, the program monitor.
- **Muted:** the story must read with the sound off, because the hero autoplays muted.

## Shot list, v2: 20 s, cut to the track

**Your choices:** about 20 s, the AI doing the edit comes first, dark and cinematic.

**Music:** "Cinematic electronic" by 331music on Pixabay (Pixabay Content License: free to use, no credit needed; made by a person, not AI; no Content ID). It runs at 141.9 BPM, so a beat is 0.423 s and a bar is 1.69 s. The film uses the track from just before its drop (36.34 s) through the 40 beats that follow, then ends on the track's opening hit, which decays naturally.

| # | Film time | Beats | Shot | What moves | Sound |
|---|---|---|---|---|---|
| 1 | 0.0–2.5 | before the drop | **The prompt** | Near-black with a slow red glow. A prompt field draws itself from the centre outwards, and a Gemini spark pulses inside it. The cursor blinks. "cut my ride into a reel" types out. Enter lands one beat before the drop, the field flashes, and everything is sucked to a point. | Room tone, real key presses, Enter. The track's last half-second before its drop swells in. |
| 2 | 2.5–6.7 | 0–10 | **The assemble** | The drop: six real ride clips burst out of that point and fly in 3D, one landing per beat, onto a timeline that draws itself (V1, A1). The audio clip's waveform is *the actual music*. Yellow beat markers pop along the ruler, and the clip edges slide to snap onto them. The red playhead sweeps across, and each clip flares as it's passed. The camera pulls back. | The drop. An impact on each landing, a snap on each edge, the playhead's zip. |
| 3 | 6.7–8.4 | 10–14 | **The name** | The playhead stops and stretches into the K's stem. The bird shape rises onto it, its yellow back fills, and "kinevo" letters itself on beside it. | A whoosh into the track's hit, then a shimmer. |
| 4 | 8.4–13.5 | 14–26 | **It really edits** | Left: the Agents panel steps tick on, one every 2 beats: *Reading the timeline · Looking at your footage · Moving 6 cuts to the beat · Checking the result*. Right: the timeline does each one live. A scan line crosses the clips, detection boxes find the rider, cuts slide onto beats, transition diamonds pop in, and whoosh clips drop onto A2. Last beat: the giant cursor nudges one clip, ⌘Z, and it snaps back. Type: "ask for the edit. **get real cuts.**" | A tick for each step, a whoosh on each cut, the ⌘Z click. |
| 5 | 13.5–16.9 | 26–34 | **The result** | The timeline collapses into a phone, and the finished reel plays: real Kinevo export frames, cut on every other beat. | The music carries it. |
| 6 | 16.9–19.4 | 34–40 | **Your AI** | "edit with the ai **you already pay for.**" lands word by word on the beats. Two small lines: Gemini · Claude. | A pop on each word. |
| 7 | 19.4–21.5 | the hit | **Outro** | On the hit, the logo lockup slams in with "free for mac, windows and linux". It holds, then fades to black for the loop. | The track's opening hit decays out. |

## Sound plan

1. **Music:** one licensed track at about 120 BPM. I map its beat grid and cut the film to it: picture follows music, not the other way round.
   - Shape: quiet intro → the drop on Enter → verse under the agent → breakdown under "still yours" → build through the features → peak on the payoff → tail out.
2. **Sound effects** from Kinevo's cleared library, 8–14 dB under the music. Each one is tied to something you see: keys, the Enter thump, clip snaps, playhead zips, whips, step ticks, grab and drop, rewind, lock, counter ticks, the logo shimmer.
3. **Mix:**
   - The music ducks 3 dB under key effects.
   - Effects pan with the picture: a clip landing on the left sounds left.
   - Mastered to −14 LUFS with a −1 dB true peak, and checked numerically and on a spectrogram.

## How it gets made

1. **Style frames:** one still per shot, so you approve the look before anything moves.
2. **Animatic:** the stills timed to the music.
3. **Full animation**, rendered frame by frame at 1920×1080.
4. **Critique rounds** on picture and sound until it's sharp.
5. **The hero:** swapped in, with the sound button and chapters, then deployed.
