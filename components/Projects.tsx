'use client';

import ProjectCard from './ProjectCard';
import SectionHeading from '@/components/ui/SectionHeading';
import Reveal from '@/components/ui/Reveal';
import type { Project } from '@/lib/projects';

// Shown first as wide flagship cards, in this order
const FEATURED = ['Liftlisted', 'FlowBoard'];

function Projects({ projects }: { projects: Project[] }) {
  const featured = FEATURED.map((title) => projects.find((p) => p.title === title)).filter((p): p is Project => !!p);
  const rest = projects.filter((p) => !featured.includes(p));

  return (
    <section id="projects" className="section-padding">
      <div className="container-max">
        <SectionHeading
          index="04"
          label="projects"
          title={
            <>
              My <span className="text-muted">Projects</span>
            </>
          }
        />

        <div className="space-y-4">
          {featured.map((project, i) => (
            <Reveal key={project._id}>
              <ProjectCard project={project} featured flip={i % 2 === 1} index={i} />
            </Reveal>
          ))}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {rest.map((project, i) => (
            <Reveal
              key={project._id}
              delay={(i % 2) * 0.06}
              // Center a lone last card instead of leaving it stuck on the left
              className={rest.length % 2 === 1 && i === rest.length - 1 ? 'sm:col-span-2 sm:mx-auto sm:w-[calc(50%-0.5rem)]' : ''}
            >
              <ProjectCard project={project} index={featured.length + i} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Projects;
