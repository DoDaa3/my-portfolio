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
  TypeScript: ['Liftlisted', 'FlowBoard', 'AI Content Studio', THIS_SITE],
  JavaScript: ['Hey Tajine', 'Ummaty'],
  'React Query': ['AI Content Studio'],
  HTML5: ['Hey Tajine', 'Ummaty'],
  CSS3: [THIS_SITE],
  'Tailwind CSS': ['Liftlisted', 'FlowBoard', 'Hey Tajine', 'Ummaty', 'AI Content Studio', 'BimoHealth', 'FCN4U', THIS_SITE],
  'Fabric.js': ['FCN4U'],

  'Node.js': ['FlowBoard'],
  Express: ['FlowBoard'],
  'Socket.io': ['FlowBoard'],
  'REST APIs': ['FlowBoard', THIS_SITE],
  MongoDB: [THIS_SITE],
  PostgreSQL: ['Liftlisted', 'FlowBoard', 'AI Content Studio'],
  Supabase: ['Liftlisted', 'AI Content Studio'],
  'AWS S3': ['BimoHealth'],
  'Paddle (payments)': ['Liftlisted'],
  'Resend (email)': ['Liftlisted'],

  Figma: ['Hey Tajine', 'Ummaty', 'BimoHealth', 'FCN4U'],
  'Responsive Design': ['FlowBoard', 'Hey Tajine', 'Ummaty', 'FCN4U', THIS_SITE],
  'UI/UX': ['Liftlisted', 'Hey Tajine', 'FCN4U'],
  Accessibility: ['Ummaty', THIS_SITE],

  Git: ['Liftlisted', 'FlowBoard', 'Hey Tajine', 'Ummaty', 'AI Content Studio', 'BimoHealth', 'FCN4U', THIS_SITE],
  GitHub: ['Liftlisted', 'FlowBoard', 'AI Content Studio', THIS_SITE],
  Vercel: ['FlowBoard', 'Hey Tajine', 'Ummaty', 'AI Content Studio', THIS_SITE],
  'Cloudflare Workers': ['Liftlisted'],
  Vitest: ['Liftlisted'],
  'SSR / SEO': ['FCN4U', THIS_SITE],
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
