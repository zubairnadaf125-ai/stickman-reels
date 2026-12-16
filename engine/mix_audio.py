#!/usr/bin/env python3
"""Builds the SFX bed (bundled CC0/CC-BY library + synthesized alarm bell) and mixes voice + music + SFX."""
import subprocess, numpy as np

SR = 48000
DUR = 92.0
LIB = '/home/user/stickman-video-director/skills/directing-stickman-videos/assets/b-audio-library/audio/'

def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

bed = np.zeros(int(DUR * SR) + SR, dtype=np.float32)
def put(sig, t, vol=1.0):
    i = int(t * SR); n = min(len(sig), len(bed) - i)
    bed[i:i + n] += sig[:n] * vol

def alarm_bell(seconds, muffled=False):
    t = np.arange(int(seconds * SR)) / SR
    tone = np.sin(2 * np.pi * 2250 * t) + 0.55 * np.sin(2 * np.pi * 3380 * t) + 0.3 * np.sin(2 * np.pi * 4500 * t)
    hammer = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 19 * t))
    cyc = t % 0.62
    gate = (cyc < 0.48).astype(np.float32) * np.exp(-cyc * 1.2)
    sig = (tone * hammer * gate * 0.22).astype(np.float32)
    k = int(0.004 * SR); env = np.ones_like(sig)
    env[:k] = np.linspace(0, 1, k); env[-k:] = np.linspace(1, 0, k)
    sig *= env
    if muffled:
        kern = np.ones(40, dtype=np.float32) / 40
        sig = np.convolve(sig, kern, mode='same') * 1.6
    return sig

# alarm rings
for a, b, v, m in [(0.0, 1.9, 0.35, False), (7.4, 9.45, 0.6, False), (14.7, 18.0, 0.35, False),
                   (27.9, 31.7, 0.65, False), (31.8, 34.3, 0.25, False), (34.4, 40.0, 0.3, False),
                   (46.8, 48.45, 0.35, True), (48.5, 60.9, 0.28, False), (87.4, 88.3, 0.3, False)]:
    put(alarm_bell(b - a, m), a, v)

tick = load(LIB + 'kenney-interface/tick_004.ogg')
for k in range(5): put(tick, 1.95 + k * 0.45, 0.8)

punch_m = load(LIB + 'kenney-impact/impactPunch_medium_002.ogg')
punch_h = load(LIB + 'kenney-impact/impactPunch_heavy_001.ogg')
bell = load(LIB + 'kenney-impact/impactBell_heavy_004.ogg')
bell_win = load(LIB + 'kenney-impact/impactBell_heavy_001.ogg')
boing = load(LIB + 'aeva-boing/boing.flac')[:int(0.9 * SR)]
bing = load(LIB + 'ez-boings/bing_01_0.mp3')
bing2 = load(LIB + 'ez-boings/bing_02.mp3')
bung = load(LIB + 'ez-boings/bung_01.mp3')
bubble = load(LIB + 'rubberduck-water-40/bubble_01.ogg')
swish = load(LIB + 'artisticdude-swishes/swish-9.wav')
swish2 = load(LIB + 'artisticdude-swishes/swish-7.wav')
step_small = load(LIB + 'kenney-interface/tick_002.ogg')
steps = [load(LIB + f'kenney-impact/footstep_wood_00{i}.ogg') for i in range(5)]
birds = load(LIB + 'isaiah-birds/birds-isaiah658_0.ogg')

put(punch_h, 13.05, 0.7)            # VS
put(punch_m, 18.0, 0.9)             # snooze slap
put(bubble, 21.25, 0.6)             # thought bubble
put(punch_h, 27.5, 0.5)             # alarm grows
put(swish, 36.8, 0.8); put(bell, 37.6, 0.6)   # pillow raised
put(swish2, 39.65, 0.8); put(punch_h, 40.0, 0.9)  # pillow slam
put(bung, 47.0, 0.6)
put(boing, 48.5, 0.6); put(swish, 48.6, 0.6)
put(bing, 51.1, 0.7)
for k in range(int((54.0 - 51.75) / 0.13)): put(step_small, 51.75 + k * 0.13, 0.5)
put(swish2, 56.6, 0.7)
for k in range(int((59.8 - 58.0) / 0.13)): put(step_small, 58.0 + k * 0.13, 0.5)
for k in range(int((60.7 - 58.1) / 0.24)): put(steps[k % 5], 58.1 + k * 0.24, 0.8)
put(bing2, 60.2, 0.5)
# birds ambience, fade in/out
seg = birds[:int((84.3 - 63.2) * SR)]
if len(seg) < int((84.3 - 63.2) * SR):
    seg = np.tile(birds, 2)[:int((84.3 - 63.2) * SR)]
fade = np.ones_like(seg); f = int(1.5 * SR)
fade[:f] = np.linspace(0, 1, f); fade[-f:] = np.linspace(1, 0, f)
put(seg * fade, 63.2, 0.35)
put(bell_win, 81.6, 0.6)
for tt in (9.5, 24.9, 45.6, 63.5, 84.3): put(swish, tt, 0.5)
put(bing, 89.6, 0.6)

bed = np.clip(bed, -1, 1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', 'sfx.wav'],
               input=bed.tobytes(), check=True)

# final mix: voice + music (comic first half, calm morning second half) + sfx
fc = (
    "[0:a]aresample=48000,adelay=0|0,apad=whole_dur=92[v];"
    "[1:a]atrim=0:61.5,asetpts=PTS-STARTPTS,volume=0.10,afade=t=in:d=0.4,afade=t=out:st=59.8:d=1.7[m1];"
    "[2:a]atrim=0:32,asetpts=PTS-STARTPTS,volume=0.13,afade=t=in:d=1.8,afade=t=out:st=30.0:d=1.5,adelay=60500|60500[m2];"
    "[3:a]volume=0.9[s];"
    "[v][m1][m2][s]amix=inputs=4:normalize=0:duration=first,atrim=0:92,"
    "loudnorm=I=-15:TP=-1.5:LRA=11[out]"
)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'voice.mp3', '-i', LIB + 'music/bgm-sneaky-snitch.mp3',
                '-i', LIB + 'music/bgm-morning.mp3', '-i', 'sfx.wav', '-filter_complex', fc, '-map', '[out]',
                '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', 'final_audio.wav'], check=True)
print('ok')
