import Hero from '@/components/Hero';
import About from '@/components/About';
import Experience from '@/components/Experience';
import GithubActivity from '@/components/GithubActivity';
import Skills from '@/components/Skills';
import Projects from '@/components/Projects';
import Testimonials from '@/components/Testimonials';
import Contact from '@/components/Contact';
import { getProjects } from '@/lib/projects';
import { getCaseStudySlug } from '@/lib/caseStudies';
import { orderProjects } from '@/lib/projectOrder';
import { getRecentContributions } from '@/lib/github';

// Rebuild the page with fresh projects from the database at most once an hour
export const revalidate = 3600;

export default async function Home() {
  const [stored, contributions] = await Promise.all([getProjects(), getRecentContributions()]);
  const projects = orderProjects(stored).map((project) => ({
    ...project,
    caseStudySlug: getCaseStudySlug(project.title),
  }));

  return (
    <>
      <Hero />
      <About projects={projects} />
      <Experience />
      {contributions && <GithubActivity days={contributions} />}
      <Skills projectTitles={projects.map((p) => p.title)} />
      <Projects projects={projects} />
      <Testimonials />
      <Contact />
    </>
  );
}
