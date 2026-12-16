#!/usr/bin/env python3
"""Hitler reel audio: voice + 3 Kevin MacLeod beds (Morning -> Classic Horror 1 -> Heartbreaking) + CC0 SFX.
Run from this folder: python3 mix_audio.py  ->  final_audio.wav (-15 LUFS)"""
import subprocess, numpy as np
LIB = '/home/user/stickman-video-director/skills/directing-stickman-videos/assets/b-audio-library/audio/'
SR, DUR = 48000, 69.2

def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()

bed = np.zeros((int(SR * (DUR + 1)), 2), np.float32)
def put(path, t, gain=1.0, maxdur=None, fade=0.0):
    a = load(path)
    if maxdur: a = a[:int(maxdur * SR)]
    if fade and len(a) > 0:
        n = min(len(a), int(fade * SR)); a[-n:] *= np.linspace(1, 0, n)[:, None]
    i = int(t * SR); j = min(len(bed), i + len(a)); bed[i:j] += a[:j - i] * gain

def music(path, t0, t1, gain, fin=1.0, fout=1.5, offset=0.0):
    a = load(path)[int(offset * SR):]
    n = int((t1 - t0) * SR); a = a[:n]
    env = np.ones(len(a), np.float32)
    k = int(fin * SR); env[:k] = np.linspace(0, 1, k)[:len(env[:k])]
    k = int(fout * SR); env[-k:] = np.minimum(env[-k:], np.linspace(1, 0, k))
    i = int(t0 * SR); bed[i:i + len(a)] += a * env[:, None] * gain

music(LIB + 'music/bgm-morning.mp3', 0.0, 18.4, 0.22, fin=0.3, fout=0.6)
music(LIB + 'music/bgm-morning.mp3', 23.9, 31.5, 0.14, fin=0.8, fout=1.0, offset=24)
music(LIB + 'music/bgm-classic-horror-1.mp3', 18.0, 24.2, 0.20, fin=0.4, fout=0.8)
music(LIB + 'music/bgm-classic-horror-1.mp3', 31.0, 54.5, 0.24, fin=1.2, fout=1.5, offset=6)
music(LIB + 'music/bgm-heartbreaking.mp3', 53.3, DUR, 0.26, fin=1.5, fout=1.5)

SW = LIB + 'artisticdude-swishes/swish-%d.wav'
for k, c in enumerate([2.3, 7.4, 19.2, 23.9, 31.2, 46.7, 50.8, 58.4]):
    put(SW % (k % 6 + 1), c - 0.12, 0.35)
put(LIB + 'kenney-impact/impactPunch_heavy_000.ogg', 0.0, 0.8)          # title stamp
put(LIB + 'kenney-rpg/bookFlip1.ogg', 7.5, 0.7)                         # 1907 flip
put(LIB + 'kenney-rpg/bookFlip2.ogg', 19.5, 0.7)                        # 1908 flip
put(LIB + 'kenney-impact/impactPunch_heavy_001.ogg', 18.1, 1.0)         # REJECTED stamp
put(LIB + 'kenney-rpg/doorClose_1.ogg', 22.5, 0.9)                      # door slam
put(LIB + 'kenney-impact/impactPunch_heavy_002.ogg', 22.6, 0.6)
put(LIB + 'kenney-interface/confirmation_001.ogg', 26.1, 0.5)           # tick
put(LIB + 'kenney-interface/error_004.ogg', 29.6, 0.5)                  # cross
for k in range(6): put(LIB + 'kenney-impact/footstep_snow_00%d.ogg' % (k % 5), 31.4 + k * 0.5, 0.35)
put(LIB + 'kenney-impact/impactBell_heavy_000.ogg', 40.5, 0.6)          # name reveal
put(LIB + 'kenney-impact/impactMetal_heavy_000.ogg', 45.8, 0.6)         # TAANASHAH
put(LIB + 'antum-fire/fire-1.wav', 47.2, 0.55, maxdur=3.6, fade=1.2)    # Europe burning
put(LIB + 'kenney-impact/impactBell_heavy_001.ogg', 54.3, 0.35)         # Holocaust (soft)
put(LIB + 'kenney-impact/impactPunch_heavy_003.ogg', 65.8, 0.5)         # CTA

np.clip(bed, -1, 1).astype(np.float32).tofile('sfx.f32')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'voice.mp3', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', 'sfx.f32',
                '-filter_complex', '[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.0[v];'
                '[1:a]volume=1.0[b];[v][b]amix=inputs=2:normalize=0:duration=longest,atrim=0:%.2f,'
                'loudnorm=I=-15:TP=-1.5:LRA=11[o]' % DUR, '-map', '[o]', '-ar', '48000', 'final_audio.wav'], check=True)
print('ok')
