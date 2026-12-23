import type { Project } from './projectData';

// Shown first, in this order
const FEATURED = ['Liftlisted', 'FlowBoard'];

export function orderProjects(projects: Project[]) {
  const featured = FEATURED.map((title) => projects.find((p) => p.title === title)).filter((p): p is Project => !!p);
  return [...featured, ...projects.filter((p) => !featured.includes(p))];
}
