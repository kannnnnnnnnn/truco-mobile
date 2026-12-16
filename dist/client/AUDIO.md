# Truco Brazil audio

## How to recreate this mix

Use personally recorded or licensed clips. Record several slides, taps, and shuffles in a quiet room on felt. Keep the microphone in one position. Trim silence, fade edges, and keep some of the soft friction before each impact.

* In cards.js, samples indexes table.wav by starting frame, duration in frames, and peak position at 44,100 Hz. The player randomly selects a different variation each time. Change the levels object to rebalance the sounds.
* In game.js, deal() triggers a quiet shuffle and one 590 ms sequence for the full deal. Each sequence has three accents for the local hand. The upcard gets a separate flip.
* play() triggers a 250 ms slide and tap immediately. The loudest transient occurs around 76 ms, giving the player quick feedback as the animation begins. resolveTrick() adds the result cue and a quieter sweep.
* The two original instrumental loops use syncopated plucked chords, bass, percussion and a bell melody. Run python compose.py with NumPy and FFmpeg to render them again. The 108 BPM menu and 96 BPM table loops each contain 16 bars of 4/4. To substitute your own music, export an exact whole-bar loop with no leading silence as menu.mp3 or table.mp3.
* createMusic() in cards.js loops the tracks at gains of 0.30 and 0.21, dropping the current gain to 38% during speech. The pause menu controls music separately. The speaker button mutes everything.
* Change the cache version in sw.js after replacing assets. Use npm start, then node check-cards.cjs and npm test in another terminal with Chrome installed.
 
The reference site used separate menu and table loops. Its music and effects are not bundled. For the identical sound, obtain the original audio files, usage rights and mix settings from the creator.

## Mixer and asset inventory

Open Pause → Audio settings. Music defaults to 85%, effects and voices to 95%. A saved music-off preference starts the music slider at zero. Levels persist on this device. Release the effects or voices slider to hear a sample. The master speaker button preserves these levels.

| Asset | Event | Sound source | Gain before user settings |
| --- | --- | --- | --- |
| table.wav / shuffle | Deck split | Brian MacIntosh, CC0 | 0.38 |
| table.wav / deal | First pass around table | Two arrangements of CC0 slides and shuffle | 0.68 |
| table.wav / play | Card selection | Four pairs of Kenney CC0 slides and placements | 0.83 |
| table.wav / flip | Upcard | Kenney CC0 fan | 0.52 |
| table.wav / collect | Trick sweep | Two Kenney CC0 shoves | 0.32 |
| table.wav / won and lost | Trick result | Original short pitched cues | 0.39 and 0.27 |
| menu.mp3 and table.mp3 | Scene change | Original compositions rendered by compose.py | 0.30 and 0.21 |
| audio/0.mp3 through audio/164.mp3 | Challenges and reactions | Synthetic English speech from voices.py using Guy, Aria and Jenny | 1.00 |

See audio-credits.txt for Foley licenses. Verify voice usage rights before commercial distribution. The mixer crossfades over half a second, reduces music during dialogue and compresses mix peaks. Voice playback keeps 25 ms before speech and up to 90 ms after it. In the project run node check-mixer.cjs with the local server running to test offline transitions and volume persistence.

## Prompts for alternate takes

These briefs describe replacements for the current recordings and code-rendered music.

**Card play** — Create four isolated takes of a playing card gliding across green felt and landing with a crisp papery tap. Capture a dry close perspective, with natural differences in pressure. Place the strongest tap near 76 ms, then decay naturally by 250 ms. No digital chime or room music. Export lossless individual WAV files.

**Deal** — Record two variations of three soft card slides in a 590 ms phrase. Accent the first at 72 ms and space the others about 176 ms apart. Keep a quiet rustle beneath the accents.

**Menu** — Compose 16 bars in 4/4 at 108 BPM for a sunny Brazilian card table. Use syncopated plucked chords, a light bell motif, bass, shaker and rim taps. Make the last beat flow into bar one. Instrumental only.

**Match** — Arrange a companion 16-bar instrumental at 96 BPM. Keep the plucked accompaniment and warm bass, leave open space between melodic replies, and reserve the foreground for card impacts and speech. Render exactly 40 seconds with looped ambience.

## Bia’s spoken tutorial

The four English clips in audio/bia-1.mp3 through audio/bia-4.mp3 use the same synthetic Aria voice as Bia. The scripts are in voices.py. Tap Bia to replay a hint. The Voices slider and master mute apply. tutorial.js samples decoded speech energy to choose closed, partly open and open mouth poses from bia.webp. Reduced motion keeps a static portrait. The clips and artwork are cached offline.

## Rooftop edition

The base menu and table loops retain the original tempo and harmony. At the table three 40-second tracks start at the same audio clock time. Muted layers keep running to preserve the beat. The music slider scales the entire group. Run python score.py alongside compose.py with NumPy and FFmpeg to render the additional original cues.

| Asset | Trigger and mix |
| --- | --- |
| groove.mp3 | At 3 points bring in syncopated hand drums and shaker |
| drive.mp3 | At 6 points add bass and plucked accents. At 9 thin out the main theme. At 12 emphasize the drums. |
| call3.mp3, call6.mp3, call9.mp3, call12.mp3 | Rising percussion accents under each challenge, through the effects channel |
| victory.mp3 and defeat.mp3 | Short contrasting musical resolutions, through the music channel |
| table.wav | Card press uses the quiet first 66 ms of one of three placements. The main tap follows on release. |
| audio/0.mp3 to audio/164.mp3 | Five alternative takes per character and event. The player and Caio share a voice bank at different playback rates. The three character voices are synthesized. |
| audio/bia-1.mp3 to audio/bia-4.mp3 | Separate tutorial narration |

The table uses a sparser arrangement at 11. The final card display shows the winning team's strongest cards from the last completed trick when available. Hands won by folding can finish without a four-card reveal.

### Additional direction for future recordings

Record Caio with a cocky, playful smile, Bia as an encouraging teammate, and Lia with dry, teasing delivery. Leave natural breaths in the takes. Make calls short enough to complete before the response, with stronger emphasis at higher stakes. Record laughs, surprise and disappointment separately in the same room and microphone position.

### Release checks

The browser checks use mobile viewports and automated audio measurements. Before distribution, test on physical iOS and Android phones, including interruptions, Bluetooth, low-volume speakers and haptics. The vibration API is optional and the game remains playable without it. Review redistribution rights for the synthetic voices before commercial release.

## Rezonasaur

The 40 clips in audio/rezo-{group}-{take}.mp3 cover Truco (0), raises to six, nine and twelve (1-3), accepting and folding (4-5), trick wins (6), losses (7), greetings (8), taps (9) and match celebrations (10). See rezo_voice.py for English dialogue, pitch and speed variations, 105 Hz high-pass filtering and -17 LUFS target. Run with Python, edge-tts and FFmpeg to regenerate missing files. The voices slider controls the clips and the shared speech channel ducks music. Portraits hold their original expressions throughout speech. A light around the active seat identifies the speaker.

## Simplified Chinese and Brazilian Portuguese

The zh and pt subfolders each include 40 Rezonasaur lines, 4 narrated practice tips and 11 lines for each of the other 3 seats. The game keeps the original English bank and shares the instrumental music and card effects across languages. Run locale_voices.py with edge-tts and FFmpeg to rebuild missing clips. The script lists all lines, voices and pitch settings. Each take targets -17 LUFS with a -2 dBTP ceiling before MP3 encoding.

## Brazil tour

City 1 to 4 use new 96 BPM arrangements generated with compose.py. The 40-second city loops share the existing synchronized groove and drive stems. Rio keeps the original arrangement. Rebuild with journey_audio.py, which also renders 14 speech clips per language for returning players, streaks, strong and weak deals, perfect hands, successful bluffs, comebacks, clutch wins, losses and match point. The voice files use the existing speech channel, ducking and mute controls. Text and speaker IDs are in journey_audio.py. The four new scene paintings use generated artwork.
Bia clips 5 through 8 introduce teams, rank order, the upcard and the opening play. Generated with basics_audio.py in English, Mandarin and Brazilian Portuguese.

Truco calls use shout_audio.py for three versions per caller and language, produced with edge-tts and processed with a pitch rise and fall, vowel stretch, compression and a short room reflection. Calls start 95 ms after the music dips. The voices slider and mute control apply.
Raises to 6, 9 and 12 use three localized takes per caller and tier from shout_audio.py. The music ducks more deeply with each raise.
