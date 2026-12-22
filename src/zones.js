// The stretches of the runway, in the order you scroll through them.
// `light` zones are pale, so their text is dark.
export const ZONES = [
  {
    id: 'timeline',
    color: '#d7192f',
    word: 'timeline',
    angle: 10,
    card: {
      title: 'a real timeline, not a black box',
      mock: 'timeline',
      chips: ['trim', 'ripple', 'razor', 'slip', '+11 tools'],
      cta: 'start editing',
      callout: 'every cut the ai makes, you can move',
    },
    more: {
      head: 'everything else on the timeline',
      items: [
        'keyframes with easing, on every setting',
        'j and l cuts, nests and track mattes',
        'multicam, lined up by sound',
        'locks that keep the ai off your clips',
        'undo for every change, whoever made it',
      ],
    },
  },
  {
    id: 'gemini',
    color: '#5a2a70',
    word: 'gemini',
    angle: -12,
    card: {
      title: 'ask for the edit, watch it land',
      mock: 'chat',
      chips: ['gemini', 'claude', 'mcp'],
      cta: 'try a prompt',
      callout: 'signs in with your google ai plan',
    },
    more: {
      head: 'everything else the agents do',
      items: [
        'edit by words: cut what is said',
        '15 recipes, in time with the music',
        "reference styles: match a video's cuts and color",
        'claude desktop and claude code, over mcp',
        'a shared context, so a new model picks up cheaply',
      ],
    },
  },
  {
    id: 'looks',
    color: '#1d5fb0',
    word: 'looks',
    angle: 8,
    card: {
      title: '56 looks, layered like film',
      mock: 'looks',
      chips: ['film stocks', 'light leaks', 'overlays'],
      cta: 'grade it',
      callout: 'each look is a stack you can open',
    },
    more: {
      head: 'everything else for the picture',
      items: [
        'film stocks from real lut files',
        '24 filmed overlays and light leaks',
        '38 transitions with live previews',
        'your own .cube looks, imported like footage',
        'adjustment layers over every track below',
      ],
    },
  },
  {
    id: 'sound',
    color: '#f28c1b',
    word: 'sound',
    angle: -9,
    card: {
      title: '171 sounds that hit on the cut',
      mock: 'sound',
      chips: ['whoosh', 'typing', 'pop', 'risers'],
      cta: 'add sounds',
      callout: 'a whoosh on every transition, in one click',
    },
    more: {
      head: 'everything else you hear',
      items: [
        'noise and room reduction, de-esser, limiter',
        'music that dips under speech',
        'voices keep their pitch at any speed',
        'record a voice-over onto the timeline',
        'search openverse for any other sound',
      ],
    },
  },
  {
    id: 'captions',
    color: '#1f7a3a',
    word: 'captions',
    angle: 11,
    card: {
      title: 'captions that look designed',
      mock: 'captions',
      chips: ['lockups', 'titles', 'fonts'],
      cta: 'write captions',
      callout: 'written on your mac, bengali and hindi too',
    },
    more: {
      head: 'everything else with words',
      items: [
        '36 title styles and 20 bundled fonts',
        'a small lead, one huge word, a line beneath',
        'import .srt and .vtt, or your own fonts',
        'pick words, and cut them from the video',
        'the parts of a reel instagram covers, marked',
      ],
    },
  },
  {
    id: 'animate',
    color: '#c98a3d',
    word: 'animate',
    angle: -10,
    card: {
      title: 'keyframes you can drag',
      mock: 'animate',
      chips: ['in', 'while', 'out'],
      cta: 'animate it',
      callout: 'speed that follows the beat',
    },
    more: {
      head: 'everything else that moves',
      items: [
        'speed curves and freeze frames',
        'slow motion with new frames, by optical flow',
        'motion tracking, masks that follow',
        'detect the subject, cut it out exactly',
        'steadying and reframing to people',
      ],
    },
  },
  {
    id: 'export',
    color: '#ffb3c4',
    light: true,
    word: 'export',
    angle: 9,
    card: {
      title: 'reels, tiktok, youtube. done.',
      mock: 'export',
      chips: ['4k', '8k', 'hevc', 'prores'],
      cta: 'export',
      callout: 'it runs while you keep editing',
    },
    more: {
      head: 'everything else on the way out',
      items: [
        'variable or constant bit rate and frame rate',
        'a queue that waits in line',
        'proxies to edit, the original to export',
        'sound only, when that is all you need',
        'the credits your video needs, ready to paste',
      ],
    },
  },
];

/** The cream stretch at the end, where the page asks you to download. */
export const FINISH = { id: 'download', color: '#fff4e2', light: true };
