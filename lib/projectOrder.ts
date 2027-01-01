// Most important first. Projects that aren't listed here go last
const ORDER = ['Liftlisted', 'Ummaty', 'Emberdeep', 'FCN4U', 'BimoHealth', 'AI Content Studio', 'Hey Tajine', 'FlowBoard'];

/** Works for project cards and case studies, which share their titles */
export function orderProjects<T extends { title: string }>(projects: T[]): T[] {
  const rank = (p: T) => {
    const i = ORDER.indexOf(p.title);
    return i === -1 ? ORDER.length : i;
  };
  return [...projects].sort((a, b) => rank(a) - rank(b));
}
