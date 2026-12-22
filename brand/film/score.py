# Builds the film's soundtrack: the music edit plus every effect on its event.
# usage: python3 -I score.py <out.wav>
# Only the approved Pixabay recordings in ../assets3 are used.
import subprocess, sys, os, random

HERE = os.path.dirname(os.path.abspath(__file__))
A = os.environ.get('ASSETS', os.path.join(HERE, '..', 'assets3'))
MUSIC = os.path.join(A, 'music', 'science44.mp3')
SFX = lambda n: os.path.join(A, 'sfx', n + '.mp3')
OUT = sys.argv[1]

BT, PH = 0.428571, 0.0299
B = lambda k: PH + k * BT
SPLICE, TAIL = 27.459, 41.173
END = SPLICE + (43.911 - TAIL)

ev = []  # (name, at, gain_db, pan -1..1, opts)
def add(name, at, db, pan=0.0, **o):
    ev.append((name, at, db, pan, o))

# ---- shot 1: the cut --------------------------------------------------
TC = B(2)
add('riser_swoosh', TC - .43, -8)
add('glass_cine', TC - .3, -7)               # its peak (0.42 in) lands just after the blade
add('impact_hit', TC - .14, -6)
add('sub_boom', TC - .05, -9)
for i, (k, p) in enumerate([(B(4), -.25), (B(5), 0), (B(6), .25)]):   # "hours" "of" "footage."
    add('glass_hit', k - .1, -21 + i, p, rate=1.0 + .06 * i)

# ---- shot 2: ask ------------------------------------------------------
add('whoosh_cine', B(8) - .42, -9, 0, fade=1.2)      # letters blow past the camera
add('whoosh_cine2', B(8.6) - .85, -16, 0)            # the slab swings up
add('glass_hit', B(9) - .1, -13, 0, rate=.84)        # it lands
add('sub_boom', B(9) - .05, -22)
random.seed(4)
n = len('turn this into a reel, on the beat')
for i in range(n):
    t = B(9.4) + i * BT / 8
    if 'turn this into a reel, on the beat'[i] == ' ' and random.random() < .5: continue
    add('ui_click', t - .07, -15 + random.uniform(-3, 1), random.uniform(-.15, .15), rate=random.uniform(1.05, 1.35))
add('ui_scifi', B(14) - .02, -6, .1)                # send
add('ui_click', B(14) - .07, -8, .1, rate=.9)
for i, p in enumerate([-.35, 0, .35]):               # three orbs pop
    add('glass_hit', B(15) + i * .05 - .1, -15, p, rate=1.2 + .1 * i)
add('riser7', B(16) - 2.25, -4, 0, fade=.6, cut=2.5)

# ---- shot 3: the agents cut it ---------------------------------------
add('whoosh_cine2', B(16) - .89, -9, -.2)            # the camera swings low
LAND = [B(18), B(20), B(22), B(24), B(26), B(28), B(29), B(30)]
for i, t in enumerate(LAND):
    p = -.55 + i * .15
    add('riser_swoosh', t - .43, -13, p, rate=1 + .03 * i)
    add('glass_hit', t - .1, -5, p, rate=1 + .045 * i)
add('riser_cine', B(32) - 3.5, -9, 0, cut=3.5)        # into the drop, cut clean on it
add('impact_cine', B(32) - 2.45, -16, 0, cut=2.5)     # a low swell under the riser, cut on the drop

# ---- shot 4: the reel --------------------------------------------------
add('impact_boom', B(32) - .1, -5)
add('sub_drop', B(32) - .05, -12, 0, start=.7, fade=1.4, cut=2.2)
add('glass_cine', B(32) - .3, -15, 0, fade=1.5)
for k in range(1, 8):
    t = B(32 + 2 * k)
    if (32 + 2 * k) % 4 == 0:
        add('whoosh_cine2', t - .89, -10, (-.4 if k % 2 else .4))
    else:
        add('impact_hit', t - .12, -19, 0, rate=1.25)
for i, k in enumerate([33, 34, 35, 36]):              # "cut" "on" "the" "beat."
    add('impact_hit', B(k) - .13, -11 + (5 if i == 3 else 0), 0, rate=1.1 - .05 * i)
add('sub_boom', B(36) - .05, -18)
add('whoosh_cine', B(38) - .45, -14, 0, fade=1)       # the letters break apart
add('whoosh_rev', B(40) - .2, -16, .3, start=.35, fade=1.2, cut=1.6)   # pull back into the phone
add('glass_hit', B(41) - .1, -18, .2, rate=.8)
for i, k in enumerate([42, 43]):                      # phone callouts
    add('ui_scifi', B(k), -18, -.4)

# ---- shot 5: every cut stays yours -------------------------------------
add('whoosh_cine', B(48) - .47, -8, .4, fade=1.2)     # whip to the window
add('impact_hit', B(48) - .13, -18)
add('ui_click', B(50) - .07, -9, .15, rate=.95)       # grab clip 3
add('whoosh_cine2', B(51) - .7, -19, .1, cut=1.2)     # it slides
add('glass_hit', B(52) - .1, -5, .1, rate=.9)         # drop
add('ui_click', B(52) - .05, -13, .1, rate=1.1)
add('sub_boom', B(52) - .05, -20)
add('impact_hit', B(53.5) - .13, -20, 0, rate=1.2)    # "stays yours."
# sound: the whoosh blocks on A2 pop
add('whoosh_cine2', B(56) - .89, -12, 0)
for i in range(7):
    add('ui_click', B(56) + i * .05 - .07, -16, -.6 + .2 * i, rate=1.3 + .05 * i)
# looks: the warm sweep runs left to right
add('whoosh_cine', B(58) - .2, -14, -.3, fade=.9)
add('glass_hit', B(58) - .1, -18, -.4, rate=1.1)
# captions: chips type onto T1
for i in range(5):
    add('ui_click', B(60) + i * BT / 2 - .07, -13, -.4 + .2 * i, rate=1.2)
add('ui_scifi', B(60), -16)
# fold into the playhead, a reversed tail building into the splice
add('whoosh_rev', SPLICE - 5.3, -7, 0, rev=True, fadein=2.0, cut=5.3)

# ---- shot 6: kinevo ------------------------------------------------------
add('impact_hit', SPLICE - .14, -5)
add('sub_boom', SPLICE - .05, -8)
add('braam', SPLICE - .22, -9, 0, fade=1.4, cut=2.8)
add('glass_cine', SPLICE - .1, -12, 0)                # light sweep over the logo
add('whoosh_cine2', SPLICE + .24 - .6, -20, -.2)      # wordmark rises
add('ui_scifi', SPLICE + .95, -20, .1)                # tagline
add('ui_click', SPLICE + 1.35 - .07, -18, .1)         # platforms

# ---- build the filter graph -------------------------------------------------
inputs = ['-i', MUSIC]
files = {}
def idx(name):
    if name not in files:
        files[name] = len(files) + 1
        inputs.extend(['-i', SFX(name)])
    return files[name]
for e in ev: idx(e[0])

g = []
# music: 0..SPLICE straight, then the final phrase. 6 ms crossfade on the seam.
g.append(f'[0:a]aresample=48000,atrim=0:{SPLICE + .006},asetpts=PTS-STARTPTS[m1]')
g.append(f'[0:a]aresample=48000,atrim={TAIL - .006}:43.911,asetpts=PTS-STARTPTS[m2]')
g.append('[m1][m2]acrossfade=d=0.012:c1=tri:c2=tri[mus0]')
# duck about 3 dB under the three structure hits
duck = '+'.join(f'between(t,{h - .02:.3f},{h + .6:.3f})*(1-(t-{h - .02:.3f})/0.62)' for h in [TC, B(32), SPLICE])
g.append(f"[mus0]volume='0.68*(1-0.45*({duck}))':eval=frame,afade=t=out:st={END - 0.9:.3f}:d=0.9[mus]")

labels = []
used = {}
for j, (name, at, db, pan, o) in enumerate(ev):
    i = files[name]
    n = used.get(name, 0); used[name] = n + 1
    chain = f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo'
    if o.get('rev'): chain += ',areverse'
    if 'rate' in o and o['rate'] != 1: chain += f",asetrate={48000 * o['rate']:.0f},aresample=48000"
    st = o.get('start', 0)
    pre = 0.0
    if at < 0: st, pre, at = st - at, 0, 0
    chain += f',atrim=start={st:.3f}'
    if 'cut' in o: chain += f":duration={o['cut']:.3f}"
    chain += ',asetpts=PTS-STARTPTS'
    if 'fadein' in o: chain += f",afade=t=in:d={o['fadein']}"
    if 'fade' in o:
        d = o.get('cut', 6)
        chain += f",afade=t=out:st={max(0, d - o['fade']) if 'cut' in o else 0.7:.3f}:d={o['fade']}"
    elif 'cut' in o:
        chain += f",afade=t=out:st={max(0, o['cut'] - .03):.3f}:d=0.03"
    l, r = (min(1, 1 - pan), min(1, 1 + pan))
    chain += f',volume={db:.1f}dB,pan=stereo|c0={l:.2f}*c0|c1={r:.2f}*c1'
    ms = int(round(at * 1000))
    chain += f',adelay={ms}|{ms}'
    g.append(chain + f'[e{j}]')
    labels.append(f'[e{j}]')

g.append(''.join(labels) + f'amix=inputs={len(labels)}:normalize=0:dropout_transition=0[fx]')
g.append('[fx]volume=6dB,highpass=f=28,alimiter=limit=0.8:attack=2:release=60:level=false[fxl]')
stem = os.environ.get('STEM')
if stem == 'fx': g.append(f'[fxl]apad,atrim=0:{END:.3f}[mix]'); g.append('[mus]anullsink')
elif stem == 'mus': g.append(f'[mus]atrim=0:{END:.3f}[mix]'); g.append('[fxl]anullsink')
else: g.append(f'[mus][fxl]amix=inputs=2:normalize=0,atrim=0:{END:.3f}[mix]')

cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(g), '-map', '[mix]', '-ar', '48000', '-c:a', 'pcm_f32le', OUT]
r = subprocess.run(cmd, capture_output=True, text=True)
if r.returncode: sys.exit(r.stderr[-1500:])
print('events', len(ev), 'files', len(files), 'length', round(END, 3))
