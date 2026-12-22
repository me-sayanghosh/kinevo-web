// The addresses people share, and what a link preview says for each.
// tools/share-pages.mjs writes a page for every stretch from this; brand/share.sh draws their pictures.
export const SHARE = {
  site: 'https://kinevo-app.pages.dev',
  home: {
    title: 'Kinevo · the video editor where AI cuts on a real timeline',
    description: 'Ask Gemini or Claude for the edit, and every cut lands on a real timeline you can change by hand. Free for macOS, Windows and Linux.',
    image: '/assets/share/home.png',
  },
  download: {
    title: 'Download Kinevo · macOS, Windows and Linux',
    description: 'The newest Kinevo for macOS, Windows and Linux. Free. Every release, with its notes and checksums.',
    image: '/assets/share/download.png',
  },
  // One for each feature, at /<key>/, which opens the home page on that tab. The last is the download page itself.
  zones: {
    timeline: { title: 'Kinevo · a real timeline, not a black box', description: 'Every cut the AI makes lands on tracks you can trim, ripple, razor and keyframe by hand.' },
    gemini: { title: 'Kinevo · ask for the edit, watch it land', description: 'Ask Gemini or Claude in plain words. It edits the timeline, with your Google AI plan or your own Claude app.' },
    looks: { title: 'Kinevo · 56 looks, layered like film', description: 'Film stocks, light leaks and grain, each look a stack you can open and change. Your own .cube looks too.' },
    sound: { title: 'Kinevo · 171 sounds that hit on the cut', description: 'Whoosh, typing and pop in one click, dialogue clean-up, and music that dips under speech.' },
    captions: { title: 'Kinevo · captions that look designed', description: 'Captions written on your Mac, Bengali and Hindi too, set in lockups with one huge word.' },
    animate: { title: 'Kinevo · keyframes you can drag', description: 'In, while and out moves, speed that follows the beat, tracking and slow motion by optical flow.' },
    export: { title: 'Kinevo · reels, tiktok, youtube. done.', description: 'Presets up to 8K, HEVC and ProRes, a queue that waits in line, and you keep editing while it runs.' },
  },
  // The pages under the footer, at /<key>/, each with its own picture.
  pages: {
    privacy: { title: 'Privacy · Kinevo', description: 'No Kinevo account, no analytics, no tracking. Your footage stays on your computer, and AI runs on your own Google or Claude account.' },
    terms: { title: 'Terms of use · Kinevo', description: 'Kinevo is free for personal and commercial work. Your videos stay yours. The rules for the app and this website, in plain words.' },
    contact: { title: 'Contact · Kinevo', description: 'Report a bug, share an idea, or ask about privacy. Kinevo is built in the open, on GitHub.' },
  },
};
