// Long-form write-ups for /projects/[slug]. `projectTitle` links a case study
// to its card in lib/projectData.ts.

export interface CaseStudyImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
  /** Tall screenshots (e.g. mobile) are shown narrower */
  portrait?: boolean;
  /** Medium width, for dialogs and dense screens that look oversized full-width */
  narrow?: boolean;
  /** Pixel art: sent as it is, because compression smears its small details */
  pixelArt?: boolean;
}

export interface CaseStudyVideo {
  /** Either a YouTube video... */
  youtubeId?: string;
  /** ...or a self-hosted video file */
  src?: string;
  poster?: string;
  /** Seconds; the embed plays only this segment */
  start?: number;
  end?: number;
  title: string;
  caption?: string;
}

export interface CaseStudy {
  slug: string;
  projectTitle: string;
  title: string;
  tagline: string;
  meta: { role: string; timeline: string; type: string; team?: string };
  stack: string[];
  liveUrl?: string;
  githubUrl?: string;
  cover?: CaseStudyImage;
  /** Shown as "See it in action" after the features */
  video?: CaseStudyVideo;
  overview: string[];
  features: string[];
  /** `lines` is the part of `program` this decision is about (1-based, inclusive) */
  decisions: { title: string; body: string; lines: [number, number] }[];
  /** Heading for `decisions`; defaults to "How I built it" */
  decisionsHeading?: string;
  /** The project boiled down to one screen of simplified code, shown next to the decisions */
  program: {
    file: string;
    code: string;
    /** Shown above the walkthrough. Defaults to debugging `file` with Node */
    command?: string;
  };
  challenge: { title: string; body: string[] };
  gallery: CaseStudyImage[];
  next: string[];
  /** Heading for `next`; defaults to "What's next" */
  nextHeading?: string;
}

export const caseStudies: CaseStudy[] = [
  {
    slug: 'liftlisted',
    projectTitle: 'Liftlisted',
    title: 'Liftlisted',
    tagline: 'Test if people want your idea before you build it: a waitlist page that shows real demand and what people would pay.',
    meta: {
      role: 'Founder: product, design & development',
      timeline: 'Mar – Nov 2026',
      type: 'My own SaaS (live, public beta)',
      team: 'Solo project',
    },
    stack: [
      'Next.js',
      'TypeScript',
      'Tailwind CSS',
      'Cloudflare Workers',
      'Workers AI',
      'Turnstile',
      'OpenNext',
      'Supabase',
      'PostgreSQL',
      'MCP server',
      'Paddle',
      'Resend',
      'Recharts',
      'Vitest',
    ],
    liveUrl: 'https://liftlisted.com',
    cover: {
      src: '/images/projects/liftlisted-home.webp',
      alt: 'Liftlisted landing page: Don’t just collect emails. Collect proof.',
      width: 1600,
      height: 1000,
    },
    overview: [
      'Most waitlists only collect emails, which says little about whether anyone would actually pay. Liftlisted gives founders a waitlist page in about 30 seconds where visitors can also pledge what they would pay (nobody is charged) and answer one survey question. It turns all of that into a demand score that can be shared publicly.',
      'I designed the product, made every product and technical decision, and run it in production with paid plans (Free, Starter and Pro). I planned each feature, reviewed and tested the code, and used AI-assisted development to ship faster.',
    ],
    features: [
      '9 page types (SaaS, app, game, product, course, community, service, local business, event), each with its own fields and wording',
      'Pledges and a one-question survey on every signup',
      'A shareable demand score report: signups, pledges, conversion and confidence',
      'Referral links with a leaderboard, plus signup milestones',
      'Embeddable signup form and an Explore page to discover ideas',
      'Email broadcasts to the waitlist and launch-link sales tracking',
      'Custom domains for customers (beta)',
      'Brand-colored themes across the page, embed, emails and link previews',
    ],
    video: {
      src: '/videos/liftlisted-demo.webm',
      poster: '/images/projects/liftlisted-report.webp',
      title: 'Liftlisted product walkthrough',
      caption: 'A 4-minute walkthrough of Liftlisted, from creating a page to reading the demand report.',
    },
    decisions: [
      {
        title: 'Run on the edge with Cloudflare Workers',
        body: 'The Next.js app runs on Cloudflare Workers through OpenNext, with automatic deploys from GitHub. Scheduled jobs handle onboarding emails and weekly summaries, and Cloudflare for SaaS gives customers their own custom domains.',
        lines: [1, 5],
      },
      {
        title: 'Security and plan limits in the database',
        body: 'Supabase Postgres uses row-level security, and plan limits are enforced in the database rather than only in the UI, so they can’t be bypassed. Sign-in uses Google or a magic link, with Turnstile for bot protection.',
        lines: [7, 9],
      },
      {
        title: 'Real billing and email',
        body: 'Subscriptions run through Paddle with webhooks keeping plans in sync. Transactional and sign-in emails are sent with Resend from the product’s own domain.',
        lines: [11, 12],
      },
      {
        title: 'Tested before it ships',
        body: '339 automated tests (Vitest) cover the core logic, and production errors are emailed to me so problems surface quickly.',
        lines: [14, 17],
      },
    ],
    program: {
      file: 'liftlisted.ts',
      code: `export default worker(nextApp, {
  runsOn: 'cloudflare-workers',
  cron: [onboardingEmails, weeklyRecap],
  customDomains: true,
});

db.waitlists
  .rowLevelSecurity('owner only')
  .limitBy((owner) => owner.plan);

paddle.on('webhook', syncPlan);
resend.from('liftlisted.com').send(email);

test('core logic', () => {
  expect(passing).toBe(339);
});
onError((error) => emailMe(error));`,
    },
    challenge: {
      title: 'Getting users',
      body: [
        'Building the product wasn’t the hardest part. The website can look great and work perfectly, but that doesn’t mean people will know it exists, or use it.',
        'Getting it in front of the right people is a separate job from writing the code, and a harder one. It’s also the problem behind Liftlisted itself: finding out if people want something before you build it.',
      ],
    },
    gallery: [
      {
        src: '/images/projects/liftlisted-report.webp',
        alt: 'Liftlisted validation report with a demand score of 78 and a chart of what people would pay',
        width: 1600,
        height: 1090,
        caption: 'The demand score report creators get (from the live demo).',
      },
      {
        src: '/images/projects/liftlisted-event.webp',
        alt: 'A Liftlisted waitlist page for an event, with date, location, signups and pledges',
        width: 1600,
        height: 920,
        caption: 'An event page: each of the 9 page types has its own fields and wording.',
      },
    ],
    nextHeading: 'Outcome',
    next: [
      'Live at liftlisted.com in public beta, with Free, Starter ($9/mo) and Pro ($19/mo) plans',
      'A public live demo anyone can try without signing up',
    ],
  },
  {
    slug: 'ummaty',
    projectTitle: 'Ummaty',
    title: 'Ummaty',
    tagline: 'A new website for a charity, where every cause has its own page and donating is always within reach.',
    meta: {
      role: 'Frontend engineer, designer of some pages',
      timeline: 'Dec 2025 – Present',
      type: 'Charity website (online, in progress)',
      team: '1 frontend dev (me) + 3 backend devs',
    },
    stack: ['React', 'TypeScript', 'Astro', 'Tailwind CSS', 'EmDash CMS', 'Cloudflare', 'React Router', 'PDF.js', 'Figma'],
    liveUrl: 'https://v2-staging.ummaty.org/',
    cover: {
      src: '/images/projects/ummaty-home.webp',
      alt: 'Ummaty home page: a carousel with the Sadaqa, Ansar, Zakat and Daawa programs',
      width: 1800,
      height: 918,
    },
    overview: [
      'Ummaty is a charity that brings water, food, education and emergency relief to people in need. Its old website looked dated, and it didn’t have a page for every cause.',
      'I build the whole frontend of the new one, and I designed some of its pages in Figma. Three backend developers work on the other side. The goal behind every page is the same: get people to donate.',
    ],
    features: [
      'A page for each of the 11 causes',
      'One donate page with all the causes in it',
      'Fundraising projects with a target and a progress bar',
      'A home page carousel for the main programs',
      'An Ansar fund page with a monthly donation option',
      'Zakat, About us and FAQ pages',
    ],
    decisions: [
      {
        title: 'From Vercel to Cloudflare, for EmDash',
        body: 'The first version ran on Vercel. We moved to Cloudflare to use EmDash, its open-source CMS built on Astro. Astro renders the pages, and the interactive parts are React components.',
        lines: [1, 4],
      },
      {
        title: 'A color and a theme for every cause',
        body: 'Red for Gaza, blue for water, pink for food aid. With this many causes, giving each one its own color and theme adds variety to the site and makes every cause easy to recognize.',
        lines: [6, 10],
      },
      {
        title: 'Donating is always within reach',
        body: 'Donations are what the site is for, so the pages keep pointing to them. There’s a Donate button in the menu, another one on the home page slides, and each fundraising card has a field to type an amount right there.',
        lines: [12, 17],
      },
    ],
    program: {
      file: 'ummaty.tsx',
      code: `export default defineConfig({
  adapter: cloudflare(),
  integrations: [react(), emdash()],
});

const themes = {
  gaza: '#c71714',
  water4all: '#1a87c9',
  feedingHope: '#cd335d',
};

export const Cause = ({ name, story }) => (
  <Page theme={themes[name]}>
    <Story text={story} />
    <DonateButton cause={name} />
  </Page>
);`,
    },
    challenge: {
      title: 'Looking right on every screen',
      body: [
        'The hardest part was the responsiveness: choosing the right breakpoints when there are so many screens to work on, and different display scales on top of that.',
        'The pages are built around large photos, which makes every size count. Today the site has breakpoints from 359px phones all the way up to 3840px (4K) screens.',
      ],
    },
    gallery: [
      {
        src: '/images/projects/ummaty-donate.webp',
        alt: 'Donate page with a Zakat al-maal photo on the left and a grid of causes on the right',
        width: 1800,
        height: 918,
        caption: 'The donate page: all the causes in one place, each with its own color.',
      },
      {
        src: '/images/projects/ummaty-fundraising.webp',
        alt: 'Three fundraising cards with a target, a progress bar, an amount field and a Donate Now button',
        width: 1800,
        height: 703,
        caption: 'Fundraising projects, with the target, the progress and the amount on each card.',
      },
      {
        src: '/images/projects/ummaty-about-mobile.webp',
        alt: 'Top of the About us page on a phone',
        width: 822,
        height: 1386,
        caption: 'The About us page on a phone.',
        portrait: true,
      },
      {
        src: '/images/projects/ummaty-ansar-mobile.webp',
        alt: 'Ansar fund section on a phone, with a button to set up a monthly donation',
        width: 822,
        height: 1386,
        caption: 'The Ansar fund on a phone, with the monthly donation button.',
        portrait: true,
      },
    ],
    next: ['Add sign-in, so people can have their own account', 'Keep building: the new site is online, and we’re still working on it'],
  },
  {
    slug: 'emberdeep',
    projectTitle: 'Emberdeep',
    title: 'Emberdeep',
    tagline: 'A dungeon for one to four friends. Every run is new, death is final, and the further away a friend is, the quieter their voice gets.',
    meta: {
      role: 'Game design, direction & testing',
      timeline: 'Dec 2026 – Jan 2027',
      type: 'Personal project (game for Mac and Windows)',
      team: 'Me, with Claude (AI) writing the code',
    },
    stack: ['Blood', 'C', 'Objective-C', 'Cloudflare Workers', 'Durable Objects', 'WebSockets', 'GitHub Actions'],
    cover: {
      src: '/images/projects/emberdeep-title.webp',
      alt: 'Emberdeep title screen: the name in glowing pixel letters above a dark dungeon room, with the main menu',
      width: 1920,
      height: 1200,
      pixelArt: true,
    },
    overview: [
      'Emberdeep is a turn-based dungeon game: fifteen floors, five bosses and six heroes, each with their own skills. Every dungeon is new. You can play alone, or go down with up to three friends who type in a room code.',
      'I directed it. I decided how playing together works, turned down the ideas that would have been boring, and found bugs by playing. The code was written with Claude, an AI, in Blood, a programming language most people have never seen.',
    ],
    features: [
      '15 floors in 5 regions, each ending with a boss',
      '6 heroes with their own skills, two of them to unlock',
      '92 items, 32 spells and 33 perks',
      'Online rooms for up to 4 friends, with a code like EMBER-4827',
      'Play on the same Wi-Fi without internet, or practice with bots',
      'Chat, quick signs, marks on monsters, and trading between friends',
      'Voice chat: hold V to talk, and the distance decides how loud you are',
      'Five saved runs at once, and a new daily dungeon every day',
    ],
    decisionsHeading: 'How it works',
    decisions: [
      {
        title: 'Everyone has their own clock',
        body: 'Away from a fight, everybody walks at their own speed and nobody waits. When monsters hunt two of you together, you fight in rounds: everyone acts once, in any order, and then the monsters move.',
        lines: [3, 7],
      },
      {
        title: 'A fallen friend leaves a soul',
        body: 'Whoever falls drops everything and becomes a ghost. A friend can carry the soul to a shrine, but it takes a place in their bag. The fallen friend comes back with 40% health and empty hands, so saving someone always costs something.',
        lines: [9, 15],
      },
      {
        title: 'Voices fade with distance',
        body: 'A friend next to you is loud and clear. The further they walk away, the quieter they get, and from 26 tiles away you hear nothing. Splitting up feels like splitting up.',
        lines: [17, 20],
      },
      {
        title: 'Every computer plays the same game',
        body: 'Each computer holds the whole dungeon, and only the moves travel between them. 104 automated tests run on Mac and on Windows, and a full four-player run ends exactly the same on both.',
        lines: [22, 24],
      },
    ],
    program: {
      file: 'emberdeep.blood',
      command: 'blood test --release',
      code: `const FLOORS = 15

// Away from a fight, nobody waits
fn can_act(hero, fight) {
  if !fight { return true }
  return !fight.acted.contains(hero)
}

fn fall(hero) {
  drop(hero.bag, Soul.of(hero))
}
fn wake_at_shrine(hero) {
  hero.health = hero.full * 40 / 100
  hero.bag = []
}

// 1 beside you, 0 from 26 tiles away
fn loudness(tiles) {
  return clamp((26 - tiles) / 22, 0, 1)
}

test 'one game on every computer' {
  assert sum(mac) == sum(windows)
}`,
    },
    challenge: {
      title: 'Turn-based, with friends',
      body: [
        'In Emberdeep, the monsters move when you move. With four people in one dungeon, whose move counts? The first idea was that everyone picks a move in secret and all moves happen together. I turned it down: I throw fire, my friend teleports into it, and nobody meant that to happen.',
        'The second idea was one clock for everyone. I turned that down too: one friend thinks about a fight while the others walk one step at a time. That’s boring. So every player got their own clock, and only people in the same fight wait for each other. Everything else about playing together is built on that.',
      ],
    },
    gallery: [
      {
        src: '/images/projects/emberdeep-team-fight.webp',
        alt: 'Four heroes in a dark room, with a fight in rounds, chat bubbles and marks on monsters',
        width: 1920,
        height: 1200,
        pixelArt: true,
        caption: 'A fight with four players: 15 seconds to choose, chat bubbles, and marks that say who takes which monster.',
      },
      {
        src: '/images/projects/emberdeep-boss.webp',
        alt: 'A hero in a moldy garden full of plants, facing a large sleeping mushroom boss',
        width: 1920,
        height: 1200,
        pixelArt: true,
        caption: 'The Rotfather, one of the five bosses, asleep in the Mould Gardens.',
      },
      {
        src: '/images/projects/emberdeep-bag.webp',
        alt: 'The bag screen: a list of items, a body with worn armor and the hero’s stats',
        width: 1920,
        height: 1200,
        pixelArt: true,
        caption: 'The bag. What you wear shows on the body.',
      },
      {
        src: '/images/projects/emberdeep-room.webp',
        alt: 'An online room with the code STORM-4432 in large letters and three friends choosing their heroes',
        width: 1920,
        height: 1200,
        pixelArt: true,
        narrow: true,
        caption: 'An online room. Friends type in the code and choose a hero.',
      },
      {
        src: '/images/projects/emberdeep-trade.webp',
        alt: 'The trade window between two friends, with a red warning because one of them took an item back',
        width: 1920,
        height: 1200,
        pixelArt: true,
        narrow: true,
        caption: 'Trading. If a friend takes something back, the window turns red, so nobody gets tricked.',
      },
    ],
    next: [
      'Play full runs with friends and change what feels wrong, too easy or too hard',
      'Share a download for Mac and Windows',
    ],
  },
  {
    slug: 'flowboard',
    projectTitle: 'FlowBoard',
    title: 'FlowBoard',
    tagline: 'A real-time collaborative Kanban board where every teammate sees changes the moment they happen.',
    meta: {
      role: 'Solo: design, frontend & backend',
      timeline: '~1 week',
      type: 'Personal project',
    },
    stack: [
      'React',
      'TypeScript',
      'Vite',
      'Tailwind CSS',
      'Node.js',
      'Express',
      'PostgreSQL',
      'Prisma',
      'Socket.io',
      'Redis',
      'Zod',
      'JWT',
    ],
    liveUrl: 'https://kanban-client-amber.vercel.app',
    githubUrl: 'https://github.com/DoDaa3/flowboard',
    cover: {
      src: '/images/projects/task-management.webp',
      alt: 'FlowBoard Kanban board with To Do, In Progress, In Review and Done columns',
      width: 1200,
      height: 625,
    },
    overview: [
      'I built FlowBoard to learn how real-time collaborative apps work under the hood, and to have a task board I would actually use myself.',
      'It goes well beyond a to-do list: teams get shared boards with roles, sprints, subtasks, comments, notifications and four different ways to look at the same work.',
    ],
    features: [
      'Drag-and-drop Kanban board with To Do, In Progress, In Review and Done columns',
      'Board, List, Calendar and Timeline views of the same tasks',
      'Live updates for everyone on a board via Socket.io',
      'Board sharing by email with Admin, Editor and Viewer roles',
      'Workspaces, sprint planning, subtasks, labels, comments and task dependencies',
      'In-app notifications, an activity log and ⌘K global search',
      'JWT authentication with email verification',
      'Dark mode and responsive layouts',
    ],
    decisions: [
      {
        title: 'One Socket.io room per board',
        body: 'Each open board joins its own room. When a task is created, edited or moved, the server broadcasts to that room only, so collaborators update instantly without unrelated users receiving traffic. A Redis adapter lets the real-time layer run across multiple server instances.',
        lines: [1, 4],
      },
      {
        title: 'Task order lives on the server, inside a transaction',
        body: 'Every task has a position. Moving a card re-numbers the affected tasks in the old and new columns inside a single Prisma transaction, then the server sends the updated board to everyone. Clients never guess the final order; they all converge on the same state.',
        lines: [6, 10],
      },
      {
        title: 'A relational model for relational data',
        body: 'Boards, columns, tasks, subtasks, labels, sprints, dependencies and memberships are deeply connected, so I used PostgreSQL with Prisma for typed queries and versioned migrations instead of a document store.',
        lines: [12, 17],
      },
      {
        title: 'Validate everything at the edge of the API',
        body: 'Every Express route validates its input with Zod before touching the database, and both the client and the server are written in TypeScript, which caught a lot of mistakes before they reached production.',
        lines: [19, 19],
      },
    ],
    program: {
      file: 'flowboard.ts',
      code: `io.adapter(redis);
io.on('connection', (socket) => {
  socket.join(\`board:\${socket.boardId}\`);
});

await prisma.$transaction([
  renumber(oldColumn),
  renumber(newColumn),
]);
io.to(\`board:\${id}\`).emit('board', board);

interface Task {
  column: Column;
  sprint?: Sprint;
  subtasks: Subtask[];
  blockedBy: Task[];
}

api.post('/tasks', zod(taskInput), save);`,
    },
    challenge: {
      title: 'Keeping everyone in sync in real time',
      body: [
        'The hardest part was making several people editing the same board feel seamless. Two users can drag cards in the same column at the same time, and each screen has to end up with the same order without flickering.',
        'Treating the server as the single source of truth for positions, applying moves in a transaction and broadcasting the result to the board room solved it: whatever happens locally, every client settles on the server’s version.',
      ],
    },
    gallery: [
      {
        src: '/images/projects/flowboard-list.webp',
        alt: 'FlowBoard list view with sortable status, priority and due date columns',
        width: 1600,
        height: 534,
        caption: 'List view: sort and filter tasks by status, priority and due date.',
      },
    ],
    next: [
      'A richer Timeline view with dependencies drawn between tasks',
      'A roadmap view for planning epics across sprints',
      'Pushing it toward a full Jira-style experience: backlog, sprint reports and burndown charts',
    ],
  },
  {
    slug: 'ai-content-studio',
    projectTitle: 'AI Content Studio',
    title: 'AI Content Studio',
    tagline: 'An AI writing assistant that streams blog posts, emails and ad copy word by word, tuned to your tone and audience.',
    meta: {
      role: 'Solo: design, frontend & backend',
      timeline: '~1 week',
      type: 'Personal project',
    },
    stack: [
      'Next.js',
      'TypeScript',
      'Tailwind CSS',
      'Supabase',
      'PostgreSQL',
      'Google Gemini',
      'React Query',
      'Framer Motion',
    ],
    liveUrl: 'https://ai-content-studio-zeta-gules.vercel.app/',
    githubUrl: 'https://github.com/DoDaa3/ai-content-studio',
    cover: {
      src: '/images/projects/ai-content-studio.webp',
      alt: 'AI Content Studio landing page: Create stunning content in seconds',
      width: 1200,
      height: 612,
    },
    overview: [
      'I built ContentStudio to learn how to ship a complete AI product end to end: authentication, a database, a third-party AI model and a polished, animated UI, all in one Next.js app.',
      'Users pick what they want to write, set the tone, length and audience, and watch the result appear in real time. Everything they generate is saved to their history.',
    ],
    features: [
      'Six content types: blog posts, emails, social captions, product descriptions, ad copy and custom prompts',
      'Tone, length and audience controls for every generation',
      'Real-time streaming output with rendered markdown',
      'A model picker between several Gemini models',
      'Saved history with search and filters, plus a dashboard with usage stats',
      'Email/password and Google sign-in, and self-serve account deletion',
      'Light and dark themes with smooth page transitions',
    ],
    decisions: [
      {
        title: 'Stream the response instead of waiting for it',
        body: 'Long-form generations can take several seconds. The API route reads Gemini’s response as a stream and forwards each chunk to the browser through a ReadableStream, so text starts appearing almost immediately. If the model fails mid-way, the error is written into the stream so the UI never hangs.',
        lines: [1, 6],
      },
      {
        title: 'Security enforced in the database',
        body: 'Generations are stored in Supabase with row-level security policies, so each user can only read and write their own rows. Even a bug in the UI can’t leak someone else’s content.',
        lines: [8, 8],
      },
      {
        title: 'All AI calls behind one server route',
        body: 'The browser never talks to the AI provider directly. One route handler validates the input, builds the prompts and only accepts models from a server-side allowlist, which keeps the API key private and made switching providers far less painful.',
        lines: [10, 14],
      },
      {
        title: 'Prompts as code',
        body: 'System and user prompts are built by small functions from the selected content type, tone, length and audience, so adding a new content type is a data change instead of a rewrite.',
        lines: [16, 18],
      },
    ],
    program: {
      file: 'route.ts',
      code: `async function* write(prompt) {
  const chunks = gemini.stream(prompt);
  for await (const chunk of chunks) {
    yield chunk.text;
  }
}

db.generations.policy('own rows only');

export async function POST(request) {
  const input = await validate(request);
  assert(models.has(input.model));
  return stream(write(toPrompt(input)));
}

const toPrompt = ({ type, ...options }) =>
  prompts[type](options);
// options: tone, length, audience`,
    },
    challenge: {
      title: 'Taming third-party services',
      body: [
        'The hardest part wasn’t the UI; it was the third parties. Wiring up Supabase auth with Google OAuth, sessions and middleware took real care.',
        'Choosing an AI provider was its own journey: I started with Claude and OpenAI, found the setup a pain for a learning project, and moved to Google Gemini. Even then, model versions and free-tier quotas kept changing, so I went from 1.5 Flash to 2.0 to 2.5 Flash. Because every AI call goes through a single route, each switch stayed small.',
      ],
    },
    gallery: [
      {
        src: '/images/projects/ai-content-studio-features.webp',
        alt: 'Feature cards: multiple content types, real-time streaming, save and organize, secure and private',
        width: 1600,
        height: 478,
        caption: 'The core features at a glance.',
      },
    ],
    next: [
      'Image generation to pair visuals with written content',
      'Diagram generation for technical posts and docs',
      'More content types and team workspaces',
    ],
  },
  {
    slug: 'fcn4u',
    projectTitle: 'FCN4U',
    title: 'FCN4U',
    tagline: 'A community content platform where every post’s thumbnail is designed in a built-in, Photoshop-style editor, which I built.',
    meta: {
      role: 'UI designer & frontend developer',
      timeline: 'At Metaverse, 2022 – 2024',
      type: 'Client project (launched)',
      team: '2 designers, 5–6 frontend devs, 1 backend dev',
    },
    stack: ['React', 'Next.js', 'Tailwind CSS', 'Fabric.js', 'Figma'],
    cover: {
      src: '/images/projects/fcn4u-desktop.webp',
      alt: 'FCN4U home feed with category filters and a grid of posts',
      width: 1600,
      height: 771,
      caption: 'Every thumbnail in this feed was designed by creators with the editor I built. (Usernames blurred for privacy.)',
    },
    overview: [
      'FCN4U (Free Community Network) is a content platform where creators share videos and posts across categories. Every post needs a strong featured image, so instead of sending creators to an external design tool, the platform has one built in.',
      'I worked on the whole website: as one of the two designers I helped shape the interface in Figma, and as one of the frontend developers I turned those designs into the product. The thumbnail editor was my task alone. It was the most challenging thing I built there, and the one I learned the most from.',
    ],
    features: [
      'Add and edit text with fonts, colors and styling',
      'Upload and place images on the canvas',
      'Draw shapes and arrows to highlight what matters',
      'Shadows and visual effects on any element',
      'A layer system to reorder, show and hide elements',
      'Export the finished design as the post’s featured image',
    ],
    video: {
      youtubeId: 'jHJkLbL3SP0',
      start: 117.5,
      end: 281.5,
      title: 'FCN4U featured image editor walkthrough',
      caption: 'The thumbnail editor I built, demoed on the live site (1:57–4:41 of the “How to create a blog post overview” video).',
    },
    decisions: [
      {
        title: 'Build the editor instead of buying one',
        body: 'No existing editor library covered everything we needed (text, images, shapes, arrows, shadows and layers working together). Fabric.js handled a small part of the canvas work; everything else I built from scratch: the tools, the layer system, the controls and the way elements behave on the canvas.',
        lines: [1, 7],
      },
      {
        title: 'Designing what I build',
        body: 'Being both a designer and a developer on the team meant I could design the editor’s interface in Figma and then implement it myself, so details didn’t get lost between design and code.',
        lines: [9, 12],
      },
      {
        title: 'Fast pages with server-side rendering',
        body: 'The platform runs on Next.js, and server-side rendering kept pages quick to load and easy for search engines to index.',
        lines: [14, 16],
      },
    ],
    program: {
      file: 'editor.tsx',
      code: `const canvas = new fabric.Canvas(element);
const tools = [text, image, shape, arrow];
const layers = new LayerStack(canvas);

layers.move(arrow).above(photo);
layers.get(title).addShadow();
post.image = canvas.export();

const design = figma.draw('editor');
export const Editor = () => (
  <Toolbar design={design} tools={tools} />
);

export async function getServerSideProps() {
  return { props: { posts: await feed() } };
}`,
    },
    challenge: {
      title: 'No library did everything',
      body: [
        'The hardest part was that the tool we wanted didn’t exist. Every library I evaluated was missing something: layers, arrows, shadows, or the flexibility to combine them the way creators expected.',
        'Building most of it myself meant designing how every element is created, selected, moved, styled and stacked, and making all of it feel as natural as a desktop design app.',
      ],
    },
    gallery: [
      {
        src: '/images/projects/fcn4u-mobile.webp',
        alt: 'FCN4U mobile feed showing a post card with its custom thumbnail',
        width: 854,
        height: 1222,
        caption: 'The responsive mobile feed.',
        portrait: true,
      },
    ],
    nextHeading: 'Outcome',
    next: [
      'FCN4U launched while the team kept shipping new features on top of it.',
    ],
  },
  {
    slug: 'bimohealth',
    projectTitle: 'BimoHealth',
    title: 'BimoHealth',
    tagline: 'An online mental health platform that lets patients find a doctor, book a session and meet them by video.',
    meta: {
      role: 'Frontend developer',
      timeline: 'At Metaverse, 2022 – 2024',
      type: 'Client project, South Africa (launched)',
      team: '1 frontend dev (me) + 1 backend dev',
    },
    stack: ['React', 'Tailwind CSS', 'Amazon Chime SDK', 'AWS S3', 'Figma'],
    cover: {
      src: '/images/projects/bimo-health.webp',
      alt: 'BimoHealth landing page: What is Mental Health?',
      width: 1200,
      height: 564,
    },
    overview: [
      'BimoHealth is a mental health consultation platform built for a client in South Africa, where stigma and limited access to services keep many people from getting help.',
      'I was the frontend developer, turning the Figma designs into the full product and working directly with one backend developer. My main features were appointment booking between patients and doctors, and the video consultations.',
    ],
    features: [
      'Doctor search for patients',
      'Appointment booking between patients and doctors',
      'Video consultations inside the platform, powered by the Amazon Chime SDK',
      'Interactive mental health assessments',
      'Secure image uploads stored on AWS S3',
      'Responsive UI built from the Figma designs',
    ],
    decisions: [
      {
        title: 'Booking built around both sides',
        body: 'A booking flow has two users with different needs: patients want to find a suitable doctor and a time quickly, and doctors need a clear view of their sessions. I built the booking screens to keep both journeys simple.',
        lines: [1, 6],
      },
      {
        title: 'Video calls inside the product',
        body: 'I integrated the Amazon Chime SDK so consultations happen in the platform itself. Patients never have to install anything or share contact details to talk to a doctor.',
        lines: [8, 11],
      },
      {
        title: 'A small team, owning the whole frontend',
        body: 'With one backend developer and me on the frontend, I owned every screen end to end, from Figma to production, and also contributed to authentication and S3 storage for secure uploads.',
        lines: [13, 17],
      },
    ],
    program: {
      file: 'consultation.tsx',
      code: `const doctor = await findDoctor(search);
const booking = await book({
  patient,
  doctor,
  time,
});

const meeting = await api.meeting(booking);
const call = new ChimeSession(meeting);
call.join(patient, doctor);
// in the browser, nothing to install

const team = {
  frontend: ['omar'],
  backend: ['one developer'],
};
await s3.upload(image, { private: true });`,
    },
    challenge: {
      title: 'Integrating the video calls',
      body: [
        'The hardest part was integrating video calls with the Amazon Chime SDK: connecting a patient and a doctor in a live session from a booked appointment, right in the browser, with the backend creating and managing each meeting.',
        'Some weeks we got blocked by new challenges, but we kept the client in the loop, and they were happy with both the result and the progress along the way.',
      ],
    },
    gallery: [
      {
        src: '/images/projects/bimohealth-videocall.webp',
        alt: 'BimoHealth video consultation screen with participants, group chat and call controls',
        width: 1800,
        height: 1220,
        caption: 'The video consultation screen (Figma design), which I implemented with the Amazon Chime SDK.',
      },
      {
        src: '/images/projects/bimohealth-appointments.webp',
        alt: 'Patient appointments calendar with booked sessions and a Book an Appointment button',
        width: 1800,
        height: 1563,
        caption: 'The patient’s appointments calendar, part of the booking feature I built (Figma design).',
      },
      {
        src: '/images/projects/bimohealth-calendar.webp',
        alt: 'Booking form with title, description, type, date, time and doctor fields',
        width: 1800,
        height: 1508,
        caption: 'Booking an appointment: pick the type, time and doctor (Figma design).',
        narrow: true,
      },
      {
        src: '/images/projects/bimohealth-doctors.webp',
        alt: 'Doctor search page with a search bar, doctor cards and pagination',
        width: 1800,
        height: 1982,
        caption: 'Doctor search (Figma design).',
        narrow: true,
      },
      {
        src: '/images/projects/bimohealth-dashboard.webp',
        alt: 'Admin dashboard with patient stats, growth charts and a patient table',
        width: 1800,
        height: 1200,
        caption: 'The admin dashboard (Figma design).',
      },
    ],
    nextHeading: 'Outcome',
    next: [
      'BimoHealth launched, and the client was happy with the project.',
    ],
  },
];

export function getCaseStudy(slug: string) {
  return caseStudies.find((study) => study.slug === slug);
}

export function getCaseStudySlug(projectTitle: string) {
  return caseStudies.find((study) => study.projectTitle === projectTitle)?.slug;
}
