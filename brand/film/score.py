"""The film's sound: the licensed track, cut to the picture, with effects from Kinevo's cleared
library tied to what's on screen. Writes mix.f32 (48 kHz stereo float)."""
import array, json, math, os, subprocess

SR = 48000
DUR = 21.5
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = '/Users/sayanghosh/Personal Projects/Kinevo/assets/pack/sounds'
TRACK = '/private/tmp/claude-501/s/292126322055/scratchpad/music/track.mp3'
D, BT = 2.5, 0.42283
bt = lambda k: D + k * BT

meta = {s['name']: s for s in json.load(open(os.path.join(LIB, '..', 'sounds.json')))}
used, cache = set(), {}
mix = array.array('f', bytes(4 * int(SR * DUR) * 2))


def decode(path, flt=''):
    cmd = ['ffmpeg', '-v', 'error', '-i', path] + (['-af', flt] if flt else []) + ['-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']
    a = array.array('f'); a.frombytes(subprocess.run(cmd, capture_output=True, check=True).stdout)
    return a


def lib(name, flt=''):
    s = meta[name]
    assert 'no license stated' not in s['credit'] and 'supplied by the user' not in s['credit'], name
    used.add(name)
    if (name, flt) not in cache:
        a = decode(os.path.join(LIB, name + '.ogg'), flt)
        cache[(name, flt)] = (a, max(abs(x) for x in a) or 1.0)
    return cache[(name, flt)]


def add(a, at, gain=1.0, start=0.0, length=None, fade_in=0.0, fade_out=0.0, pan=0.0, env=None):
    n = len(a) // 2
    s0 = int(start * SR); s1 = n if length is None else min(n, s0 + int(length * SR))
    lg, rg = gain * min(1, 1 - pan), gain * min(1, 1 + pan)
    o = int(round(at * SR)); fi, fo = int(fade_in * SR), int(fade_out * SR); tot = s1 - s0
    M = len(mix) // 2
    for i in range(tot):
        j = o + i
        if j < 0: continue
        if j >= M: break
        e = 1.0
        if fi and i < fi: e = (i / fi) ** 2
        if fo and i > tot - fo: e *= (tot - i) / fo
        if env: e *= env(j / SR)
        k = (s0 + i) * 2
        mix[2 * j] += a[k] * lg * e
        mix[2 * j + 1] += a[k + 1] * rg * e


def put(name, at, db, flt='', peak_at=None, pan=0.0, **kw):
    a, peak = lib(name, flt)
    if peak_at is not None: at -= peak_at
    add(a, at, 10 ** (db / 20) / peak, pan=pan, **kw)


# ---------- the music ----------
music = decode(TRACK)
OFF = 36.34 - D                      # film time = track time - OFF
END = bt(40)                         # the next section starts here; the opening hit takes over


def music_env(t):
    if t < D:                        # the build swells up out of silence under the prompt
        return 0.0 if t < 0.9 else ((t - 0.9) / (D - 0.9)) ** 2.4 * 0.9
    if bt(14) <= t < bt(26):         # under the agent's steps, room for the interface sounds
        return 10 ** (-2.5 / 20)
    return 1.0


add(music, 0.0, 1.0, start=OFF, length=END - 0.0 + 0.012, fade_out=0.012, env=music_env)
# the track's opening hit, its transient on the downbeat, decaying out
add(music, END - (0.42 - 0.30), 1.0, start=0.30, length=DUR - END + 0.2, fade_out=1.1)

# ---------- 1: the prompt ----------
put('room', 0.0, -42, flt='highpass=f=120', length=2.6, fade_in=0.3, fade_out=0.3)
TYPE = 'cut my ride into a reel'
t = 0.72
for i, ch in enumerate(TYPE):
    put('key', t, -20 + (2 if ch == ' ' else 0) + ((i * 5) % 3 - 1), flt='highpass=f=700', pan=-0.25 + 0.5 * i / len(TYPE))
    t += 0.046 + ((i * 7) % 5) * 0.008 + (0.03 if ch == ' ' else 0)
put('key', 1.9, -15, flt='highpass=f=400', pan=0.45)
put('click', bt(-1), -12, pan=0.45)
put('punch', bt(-1), -22, flt='lowpass=f=900')
put('impact_suck', 2.47, -15, peak_at=0.45)
put('reverse_whoosh', 2.49, -16, peak_at=0.65)

# ---------- 2: the assemble ----------
put('impact_big_real', D, -12, peak_at=0.03)
put('whoosh_real_swipe', D + 0.03, -17, peak_at=0.06)
SLOTS = [0.07, 0.2, 0.33, 0.5, 0.68, 0.86]          # where each clip lands, left to right
for i in range(6):
    land = bt(i + 1); pan = -0.8 + 1.6 * SLOTS[i]
    put('whoosh_fast', land, -21, peak_at=0.08, pan=pan)
    put('punch', land, -17, pan=pan)
    put('shutter', land + 0.005, -22, flt='highpass=f=600', peak_at=0.06, pan=pan)
for j in range(15):
    put('click', bt(6.2) + j * 0.022, -29 + j * 0.2, flt='highpass=f=3000', pan=-0.8 + 1.6 * j / 14)
for i in range(7):
    put('pop', bt(7) + 0.02 + i * 0.018, -24, pan=-0.8 + 1.6 * i / 6)
put('swish_soft', bt(7), -20, peak_at=0.09)
put('pop_bubble', D + 0.2, -24)
put('ding', bt(7.2), -24, flt='highpass=f=500')
put('whoosh_slow', bt(8.6), -23, peak_at=0.41, pan=0.2)
put('riser_rush', bt(10), -19, peak_at=1.75)

# ---------- 3: the name ----------
put('whoosh_hard', bt(10), -14, peak_at=0.21)
put('impact_punch', bt(12), -16, peak_at=0.06)
put('shimmer_short', bt(12) + 0.15, -21)
put('pop', bt(13) + 0.3, -20)

# ---------- 4: the agent ----------
put('swish_blade', bt(14), -18, peak_at=0.07)
put('scan', bt(15), -27, flt='highpass=f=400', pan=0.4)
for i in range(4):
    at = bt(15 + i * 2)
    put('click', at, -22, pan=-0.45)
    put('pop_bubble', at + BT * 1.7, -21, pan=-0.45)
for i in range(6):
    put('click', bt(17) + i * 0.12, -28, flt='highpass=f=2500', pan=0.1 + 0.12 * i)
for i in range(5):
    put('whoosh_fast', bt(19) + i * BT / 2 + 0.1, -21, peak_at=0.08, pan=0.15 + 0.13 * i)
    put('pop', bt(19) + i * BT / 2 + 0.12, -25, pan=0.15 + 0.13 * i)
put('whoosh_slow', bt(22), -25, peak_at=0.41, pan=0.4)
put('ding', bt(23), -23, flt='highpass=f=500', pan=-0.45)
put('click', bt(24), -18, pan=0.25)
put('swish_soft', bt(24.3), -23, peak_at=0.09, pan=0.3)
put('key', bt(25.2), -15, flt='highpass=f=400', pan=0.35)
put('key', bt(25.2) + 0.03, -16, flt='highpass=f=400', pan=0.4)
put('reverse_whoosh', bt(25.45), -20, peak_at=0.65, pan=0.3)

# ---------- 5: the result ----------
put('whoosh_deep', bt(26) + 0.15, -15, peak_at=0.43)
for i in range(3):
    put('pop', bt(29 + i), -21, pan=0.5)
put('whoosh_hard', bt(34), -15, peak_at=0.21, pan=-0.3)

# ---------- 6 ----------
for at in [bt(34), bt(35), bt(35.5), bt(36), bt(37), bt(38), bt(39)]:
    put('pop', at, -27)

# ---------- 7 ----------
put('impact', END, -14, peak_at=0.04)
put('shimmer_short', END + 0.08, -22)

mix.tofile(open(os.path.join(HERE, 'mix.f32'), 'wb'))
credits = sorted({meta[n]['credit'] for n in used})
json.dump({'music': '"Cinematic electronic" by 331music, Pixabay Content License', 'effects': sorted(used), 'credits': credits},
          open(os.path.join(HERE, 'credits.json'), 'w'), indent=1)
print(len(used), 'library sounds, all cleared')
