// Kinevo's features, in the order the home page's tabs list them. Each has its own page (/timeline/ and
// so on) and its own link-preview picture (brand/share.html).
// On the home page: sub, the first four moves and the screenshots in shots.
// In the picture: bg the card, fg the ink on it, side the darker edge used for depth; kind picks the outline
// drawing on the plate (see drawings.js) and cap its caption, ui the two little cards, chips and more the pills.
export const ZONES = [
  {
    key: 'timeline', bg: '#D7192F', fg: '#FFF4E2', side: '#8E0E20',
    sub: 'a real timeline, not a black box', kind: 'timeline', cap: 'every cut stays yours',
    chips: ['trim', 'ripple', 'razor'], more: ['slip', 'slide', 'rate stretch'], ui: ['beat', 'undo'],
    shots: [{ src: 'timeline', w: 1600, h: 827, alt: 'The Kinevo timeline: five clips on the video track, two titles above, the ride\'s audio, whooshes on the cuts and wind underneath.' }],
    moves: [
      'as many layers as you need, that move together',
      'picture and sound split on import, still linked',
      'snapping to the beat',
      'keyframes with easing you can shape by hand',
      'j and l cuts, nests and track mattes',
      'multicam, lined up by sound',
      "premiere's tool letters: v, c, b, n",
      'locks that keep the ai off your clips',
      'undo for every change, whoever made it',
    ],
  },
  {
    key: 'agents', bg: '#5A2A70', fg: '#FFF4E2', side: '#2E1240',
    sub: 'ask for the edit, watch it land', kind: 'chat', cap: 'cut it on the beat',
    chips: ['agents', 'your own plan', 'mcp'], more: ['edit by words', '15 recipes', 'reference styles'], ui: ['moved', 'drop'],
    shots: [{ src: 'gemini', w: 1100, h: 981, alt: 'Kinevo with a request ready to send: the Agents panel offers make the cuts faster and land them on the beat, add captions, a warm film look and sounds on the cuts, beside the program monitor showing every road has a story over a mountain road.' }],
    moves: [
      'ask in plain words, it edits the timeline',
      'sign in with the ai plan you already have',
      'desktop agents join in, over mcp',
      'edit by words: cut what is said',
      '15 recipes, in time with the music',
      "reference styles: match a video's cuts and color",
      'drag a look or a sound into the chat',
      'chat history kept with each project',
      'a shared context, so a new model picks up cheaply',
    ],
  },
  {
    key: 'looks', bg: '#1D5FB0', fg: '#FFF4E2', side: '#0E3566',
    sub: '84 looks, layered like film', kind: 'looks', cap: 'warm stock, gold leak',
    chips: ['film', 'leaks', 'overlays'], more: ['transitions', '.cube luts', 'grain'], ui: ['stack', 'leak'],
    shots: [{ src: 'looks', w: 898, h: 930, alt: 'The Effects panel open on film stocks: warm portrait film, soft portrait film, evening film, vivid travel film and more, previewed on a motorbike.' }],
    moves: [
      '84 layered looks with live previews',
      'film stocks from real lut files',
      'a color panel: scopes, wheels and curves',
      '24 filmed overlays and light leaks',
      '38 transitions',
      'your own .cube looks, imported like footage',
      'color layers over every track below',
      'blend modes for every clip',
      'masks that follow what they cover',
    ],
  },
  {
    key: 'sound', bg: '#F28C1B', fg: '#1E1412', side: '#9A5200',
    sub: '129 sounds that hit on the cut', kind: 'sound', cap: 'a whoosh on every cut',
    chips: ['whoosh', 'typing', 'pop'], more: ['risers', 'impacts', 'openverse'], ui: ['reels', 'mic'],
    shots: [{ src: 'sound', w: 1600, h: 693, alt: 'The timeline\'s sound: the ride\'s audio, a whoosh landing on every cut, and wind under the whole reel.' }],
    moves: [
      '129 recorded and designed sounds',
      'for reels: every transition gets its whoosh',
      'search openverse for any other sound',
      'noise and room reduction, de-esser, limiter',
      'two equalizers and a compressor',
      'matched loudness',
      'music that dips under speech',
      'voices keep their pitch at any speed',
      'record a voice-over onto the timeline',
    ],
  },
  {
    key: 'captions', bg: '#1F7A3A', fg: '#FFF4E2', side: '#0E4420',
    sub: 'captions that look designed', kind: 'captions', cap: 'one huge word',
    chips: ['lockups', 'titles', 'fonts'], more: ['.srt', '.vtt', 'your fonts'], ui: ['lang', 'fonts'],
    shots: [{ src: 'captions', w: 898, h: 930, alt: 'The Captions panel: premium lockups such as lockup ink, lockup white, gilded and editor\'s cut, with styles from behind the person to neon, desi, retro and trends.' }],
    moves: [
      'captions written on your mac, offline',
      'bengali and hindi, and more',
      'lockups: a small lead, one huge word',
      '63 title styles',
      '20 bundled fonts, hindi included',
      'import .srt and .vtt subtitles',
      'your own .ttf and .otf fonts',
      'pick words, and cut them from the video',
      'the parts of a reel instagram covers, marked',
    ],
  },
  {
    key: 'animate', bg: '#C98A3D', fg: '#1E1412', side: '#7A4F1C',
    sub: '56 motion graphics, ready to change', kind: 'animate', cap: 'in, while, out',
    chips: ['in', 'while', 'out'], more: ['speed curves', 'freeze', 'reverse'], ui: ['ramp', 'track'],
    shots: [{ src: 'motion', w: 888, h: 920, alt: 'The Motion graphics list in Kinevo: orbit, text orbit, couch wall, headline wall, frame break and cover story, each previewed around a rider in a helmet.' }],
    moves: [
      '56 templates: glass, graphs, maps, chats, cards',
      'change their words, numbers, colors and pictures',
      'keep your own as a template for any project',
      'springs, motion blur, curves shaped by hand',
      'speed curves that follow the beat, and freeze frames',
      'slow motion with new frames, by optical flow',
      'reverse, and voices keep their pitch',
      'motion tracking, masks that follow, exact cut-outs',
      'steadying and reframing to people',
    ],
  },
  {
    key: 'export', bg: '#FFB3C4', fg: '#1E1412', side: '#B8667F',
    sub: 'reels, tiktok, youtube. done.', kind: 'export', cap: 'exported. post it.',
    chips: ['reels', '4k', 'prores'], more: ['8k', 'hevc', 'sound only'], ui: ['queue', 'file'],
    shots: [{ src: 'export', w: 1400, h: 994, alt: 'The Export window: presets for Instagram Reel, TikTok, YouTube 1080p and 4K, 8K, HEVC, ProRes and audio only, with the format, size and quality settings beside a preview of the reel.' }],
    moves: [
      'presets for reels, tiktok and youtube',
      '4k and 8k',
      'hevc and prores',
      'variable or constant bit rate',
      'variable or constant frame rate',
      'it runs while you keep editing',
      'a queue that waits in line',
      'proxies to edit, the original to export',
      'sound only, when that is all you need',
    ],
  },
  // Not a feature tab: the download page, which only needs its colours here, for its film frame in the
  // download picture and so the feature pictures count it.
  { key: 'download', bg: '#FFF4E2', fg: '#1E1412', last: true },
];

/** The address to share for a stretch: its own page, or the download page for the last one. */
export const zonePath = (z) => (z.last ? '/download/' : `/${z.key}/`);

/** One line per feature, shown on its tab on the home page. */
export const ABOUT = {
  timeline: 'trim, ripple, razor and keyframes, on tracks you can see and change.',
  agents: 'ask the agents for the edit. it lands on the timeline as real cuts.',
  looks: '84 looks, each a stack of film stock, light and texture you can open.',
  sound: '129 sounds that land their hit on your cut, plus dialogue tools.',
  captions: 'captions written on your mac, set in lockups that look designed.',
  animate: 'templates that arrive as ordinary clips, and keyframes you can drag.',
  export: 'reels, tiktok and youtube presets, up to 8k, while you keep editing.',
};
