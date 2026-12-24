// The addresses people share, and what a link preview says for each.
// tools/share-pages.mjs writes a page for every stretch from this; brand/share.sh draws their pictures.
export const SHARE = {
  site: 'https://kinevo-app.pages.dev',
  home: {
    title: 'Kinevo · the video editor where AI cuts on a real timeline',
    description: 'Ask the agents for the edit, and every cut lands on a real timeline you can change by hand. For macOS, Windows and Linux.',
    image: '/assets/share/home.png',
  },
  download: {
    title: 'Install Kinevo · macOS, Windows and Linux',
    description: 'One command installs the newest Kinevo on macOS, Windows or Linux, and updates it. Every release, with its notes.',
    image: '/assets/share/download.png',
  },
  // One for each feature, at /<key>/, which opens the home page on that tab. The last is the download page itself.
  zones: {
    timeline: { title: 'Kinevo · a real timeline, not a black box', description: 'Every cut the AI makes lands on tracks you can trim, ripple, razor and keyframe by hand.' },
    agents: { title: 'Kinevo · ask for the edit, watch it land', description: 'Ask the agents in plain words. They edit the timeline, on the AI plan you already have.' },
    looks: { title: 'Kinevo · 84 looks, layered like film', description: 'Film stocks, light leaks and grain, each look a stack you can open and change. Your own .cube looks too.' },
    sound: { title: 'Kinevo · 129 sounds that hit on the cut', description: 'Whoosh, typing and pop in one click, dialogue clean-up, and music that dips under speech.' },
    captions: { title: 'Kinevo · captions that look designed', description: 'Captions written on your Mac, Bengali and Hindi too, set in lockups with one huge word.' },
    animate: { title: 'Kinevo · 56 motion graphics, ready to change', description: 'Glass, graphs, maps, chats and cards that arrive as ordinary clips, with springs, motion blur and speed that follows the beat.' },
    export: { title: 'Kinevo · reels, tiktok, youtube. done.', description: 'Presets up to 8K, HEVC and ProRes, a queue that waits in line, and you keep editing while it runs.' },
  },
  // The pages under the footer, at /<key>/, each with its own picture.
  pages: {
    privacy: { title: 'Privacy · Kinevo', description: 'No Kinevo account, no analytics, no tracking. Your footage stays on your computer, and AI runs on your own Google or Claude account.' },
    terms: { title: 'Terms of use · Kinevo', description: 'Kinevo is for personal and commercial work. Your videos stay yours. The rules for the app and this website, in plain words.' },
    contact: { title: 'Contact · Kinevo', description: 'Report a bug, share an idea, or ask about privacy, on GitHub or by email.' },
  },
};
