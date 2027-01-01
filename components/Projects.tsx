'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Lock } from 'lucide-react';
import ProjectStage, { shotPosition } from './ProjectStage';
import SectionHeading from '@/components/ui/SectionHeading';
import GlyphImage from '@/components/ui/GlyphImage';
import { GithubIcon } from '@/components/ui/BrandIcons';
import { projectAnchor } from '@/lib/skillUsage';
import type { Project } from '@/lib/projects';

const MOBILE_CELL = { w: 6, h: 10, font: 9 };

function Projects({ projects }: { projects: Project[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);

  // The project crossing the middle of the screen is the one on stage
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.index))),
      { rootMargin: '-50% 0px -50% 0px' }
    );
    listRef.current?.querySelectorAll('[data-index]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [projects]);

  return (
    <section id="projects" className="section-padding">
      <div className="container-max">
        <SectionHeading title="My projects" command="npm run build --workspaces" />

        <div className="lg:grid lg:grid-cols-[5fr_7fr] lg:gap-16">
          <ol ref={listRef} className="space-y-20 lg:space-y-0">
            {projects.map((project, i) => (
              <li
                key={project._id}
                id={projectAnchor(project.title)}
                data-index={i}
                className={`flex flex-col justify-center transition-opacity duration-500 lg:min-h-[62vh] lg:scroll-mt-[19vh] ${active === i ? '' : 'lg:opacity-50'}`}
              >
                {project.image && (
                  <GlyphImage
                    src={project.image}
                    alt={`Screenshot of ${project.title}`}
                    sizes="(min-width: 1024px) 1px, 100vw"
                    look="screen"
                    position={shotPosition(project)}
                    cell={MOBILE_CELL}
                    start="picture"
                    compileOnView
                    className="mb-6 aspect-[48/25] w-full rounded-lg bg-[#0b1636] ring-1 ring-line-strong lg:hidden"
                  />
                )}
                <h3 className="text-3xl font-semibold tracking-[-0.03em] text-fg sm:text-5xl">{project.title}</h3>
                <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-muted">{project.description}</p>
                <p className="mt-5 font-mono text-sm leading-relaxed text-primary-600 dark:text-primary-300">{project.techStack.join(', ')}</p>
                <Actions project={project} />
              </li>
            ))}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-[19vh] flex h-[62vh] flex-col justify-center">
              <ProjectStage projects={projects} active={active} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Actions({ project }: { project: Project }) {
  const link = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface-2';
  return (
    <div className={`mt-7 flex flex-wrap items-center gap-2 ${project.caseStudySlug ? '' : '-ml-3'}`}>
      {project.caseStudySlug && (
        <Link href={`/projects/${project.caseStudySlug}`} className="btn-cobalt group mr-1">
          Read case study
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
      {project.liveUrl && (
        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className={link}>
          Live demo
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </a>
      )}
      {project.githubUrl && (
        <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className={link}>
          <GithubIcon />
          GitHub
        </a>
      )}
      {!project.liveUrl && !project.githubUrl && (
        <span className="inline-flex items-center gap-1.5 px-2 text-sm text-muted">
          <Lock className="h-3.5 w-3.5" aria-hidden />
          {project.linkNote ?? 'Private client project'}
        </span>
      )}
    </div>
  );
}

export default Projects;
