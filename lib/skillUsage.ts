import { skillCategories } from './profile';

/** This portfolio also counts as a place where a skill is used */
export const THIS_SITE = 'This site';

/**
 * Where each skill in lib/profile.ts was really used. Names match the project titles.
 * It sizes the tiles in the Skills section and powers its "tree-shake" filter, so only
 * list a project here if you could show that skill in it during an interview.
 */
const USED_IN: Record<string, string[]> = {
  'React.js': ['Liftlisted', 'FlowBoard', 'Ummaty', 'AI Content Studio', 'BimoHealth', 'FCN4U', THIS_SITE],
  'Next.js': ['Liftlisted', 'AI Content Studio', 'FCN4U', THIS_SITE],
  Astro: ['Ummaty'],
  TypeScript: ['Liftlisted', 'FlowBoard', 'Ummaty', 'AI Content Studio', THIS_SITE],
  JavaScript: ['Hey Tajine', 'Ummaty', 'Emberdeep'],
  'React Query': ['AI Content Studio'],
  'React Router': ['Ummaty'],
  HTML5: ['Hey Tajine', 'Ummaty'],
  CSS3: [THIS_SITE],
  'Tailwind CSS': ['Liftlisted', 'FlowBoard', 'Hey Tajine', 'Ummaty', 'AI Content Studio', 'BimoHealth', 'FCN4U', THIS_SITE],
  'Fabric.js': ['FCN4U'],
  Recharts: ['Liftlisted'],
  'PDF.js': ['Ummaty'],

  'Node.js': ['FlowBoard'],
  Express: ['FlowBoard'],
  'Socket.io': ['FlowBoard'],
  WebSockets: ['Emberdeep'],
  'REST APIs': ['Liftlisted', 'FlowBoard', THIS_SITE],
  MongoDB: [THIS_SITE],
  PostgreSQL: ['Liftlisted', 'FlowBoard', 'AI Content Studio'],
  Supabase: ['Liftlisted', 'AI Content Studio'],
  'AWS S3': ['BimoHealth'],
  'Paddle (payments)': ['Liftlisted'],
  'Resend (email)': ['Liftlisted'],
  'MCP servers': ['Liftlisted'],
  'Workers AI': ['Liftlisted'],
  'Durable Objects': ['Emberdeep'],

  Figma: ['Hey Tajine', 'Ummaty', 'BimoHealth', 'FCN4U'],
  'Responsive Design': ['FlowBoard', 'Hey Tajine', 'Ummaty', 'FCN4U', THIS_SITE],
  'UI/UX': ['Liftlisted', 'Hey Tajine', 'Emberdeep', 'FCN4U'],
  Accessibility: ['Ummaty', THIS_SITE],

  Git: ['Liftlisted', 'FlowBoard', 'Hey Tajine', 'Ummaty', 'Emberdeep', 'AI Content Studio', 'BimoHealth', 'FCN4U', THIS_SITE],
  GitHub: ['Liftlisted', 'FlowBoard', 'Ummaty', 'Emberdeep', 'AI Content Studio', THIS_SITE],
  'GitHub Actions': ['Emberdeep'],
  Vercel: ['FlowBoard', 'Hey Tajine', 'Ummaty', 'AI Content Studio', THIS_SITE],
  Cloudflare: ['Liftlisted', 'Ummaty', 'Emberdeep'],
  'Cloudflare Workers': ['Liftlisted', 'Emberdeep'],
  Turnstile: ['Liftlisted'],
  OpenNext: ['Liftlisted'],
  'EmDash CMS': ['Ummaty'],
  Vitest: ['Liftlisted'],
  'SSR / SEO': ['Liftlisted', 'FCN4U', THIS_SITE],
  i18n: ['Liftlisted'],

  Blood: ['Emberdeep'],
  C: ['Emberdeep'],
  'Objective-C': ['Emberdeep'],
  'Game design': ['Emberdeep'],
};

export interface SkillModule {
  name: string;
  category: string;
  usedIn: string[];
}

export const skillModules: SkillModule[] = skillCategories.flatMap((category) =>
  category.skills.map((skill) => ({ name: skill.name, category: category.title, usedIn: USED_IN[skill.name] ?? [] }))
);

/** The id of a project's block on the page, for links that jump to it */
export const projectAnchor = (title: string) => `project-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
