---
name: reel
description: Make a Hindi stickman Reel (9:16, Hinglish captions) for the topic the user gives. Use when the user types /reel <topic>, or asks for a reel, script, or voice-over video on a topic. Always deliver the script first, then wait for the user's own voice-over before rendering.
argument-hint: <topic, जैसे "शहद कभी ख़राब नहीं होता">
---

# /reel — हिंदी स्टिकमैन रील

Topic: $ARGUMENTS

Follow the workflow in the repo's `CLAUDE.md` exactly. In short:

## Content scope (always)
Every reel must be about **Islamic history**, especially its famous battles and ghazwat, and major figures and events.
Topic suggestions stay within this scope. Keep a respectful, inspiring storytelling tone (no comedy) and use well-established facts.
**Never depict prophets (especially the Prophet ﷺ), the Sahaba or the Ahl al-Bayt as characters, faces or stick figures.** Use maps,
arrows, banners, faceless army silhouettes, forts, ships, icons and text instead. Show later rulers and commanders as faceless
silhouettes too. See "कंटेंट का दायरा" in `CLAUDE.md`.

## Stage 1: Script (stop after this)
1. **Ask about the topic first.** If no topic was given, suggest 4–5 Islamic-history reel topics (battles, ghazwat, great figures and events; each with a one-line hook) and ask the user to choose one, or give their own. Wait for their answer. Never pick a topic yourself.
2. Write the script **only on that topic**: Hindi in Devanagari, no numbering, flowing like a story, 50–90 seconds when spoken.
   It should open with a hook line and end with a comment question. For a fact topic, use only facts you are sure are true.
3. Save it to `scripts/<topic-slug>.md`, show it in chat, and give delivery tips (where to pause, the energy in each part).
4. Tell the user to record it in the ElevenLabs voice "Bunty – Punchy, Crisp and Reel King" (voice_id `FZkK3TvQ0pjyDmT8fzIW`)
   and upload the MP3. **Stop here.** Do not generate a voice yourself (no ElevenLabs credits, no Edge TTS).

## Stage 2: Reel (after the user uploads the voice-over)
1. Set up the machine if needed (see "Setup" in `CLAUDE.md`).
2. Copy the upload to `reels/<slug>/voice.mp3`. Get word timings with faster-whisper (`medium`, `language="hi"`)
   and save them to `reels/<slug>/transcript.json`.
3. Write the scenes for this topic, reusing the helpers in `engine/render.py` (stick figure, faces, props, bubbles,
   bursts, sun, birds) and the reel layer in `engine/render_reel.py` (9:16 camera, Hinglish word-by-word captions,
   vignette, top tag, progress bar). Put topic-specific scene code in `reels/<slug>/scenes.py`.
4. Build the Reel:
   - 1080×1920, 24 fps.
   - Captions and big on-screen words in **Hinglish** (Roman-script Hindi).
   - Colourful sets, camera moves, SFX from the bundled CC0 library, and light music.
5. Check stills from every scene before rendering everything, then render, mix (`engine/mix_audio.py` pattern, -15 LUFS)
   and mux to `reels/<slug>/<slug>-reel.mp4`.
6. Send the MP4 to the user, with the music credit for the description if Kevin MacLeod music was used
   (also written to `reels/<slug>/CREDITS.txt`).
7. Commit and push to `main`, and add the reel to the table in `README.md`.
