'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Lock } from 'lucide-react';
import SpotlightCard from '@/components/ui/SpotlightCard';
import TiltFrame from '@/components/ui/TiltFrame';
import Magnetic from '@/components/ui/Magnetic';
import { GithubIcon } from '@/components/ui/BrandIcons';
import type { Project } from '@/lib/projects';

interface ProjectCardProps {
  project: Project;
  /** Wide flagship layout with a tilting preview */
  featured?: boolean;
  /** Put the preview on the right (featured cards alternate) */
  flip?: boolean;
  index?: number;
}

function Preview({ project, sizes }: { project: Project; sizes: string }) {
  if (project.image) {
    return (
      <Image
        src={project.image}
        alt={project.title}
        fill
        sizes={sizes}
        style={{ objectPosition: project.imagePosition || 'top' }}
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />
    );
  }
  // No screenshot (e.g. client work we can't show): a styled title card instead
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-surface-2">
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage: 'radial-gradient(circle at center, var(--line-strong) 1px, transparent 1.5px)',
          backgroundSize: '18px 18px',
        }}
      />
      <div className="relative px-6 text-center">
        <p className="text-3xl font-semibold tracking-tight text-fg">{project.title}</p>
        <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-gray-500">&lt;/&gt; Client project</p>
      </div>
    </div>
  );
}

function Actions({ project }: { project: Project }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      {project.caseStudySlug && (
        <Magnetic strength={0.2}>
          <Link href={`/projects/${project.caseStudySlug}`} className="btn-primary group/cs px-4 py-2">
            Read case study
            <ArrowRight className="h-4 w-4 transition-transform group-hover/cs:translate-x-0.5" aria-hidden />
          </Link>
        </Magnetic>
      )}
      {project.liveUrl && (
        <Magnetic strength={0.2}>
          <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost px-4 py-2">
            Live Demo
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        </Magnetic>
      )}
      {project.githubUrl && (
        <Magnetic strength={0.2}>
          <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost px-4 py-2">
            <GithubIcon />
            GitHub
          </a>
        </Magnetic>
      )}
      {!project.liveUrl && !project.githubUrl && (
        <span className="inline-flex items-center gap-1.5 px-2 font-mono text-[11px] text-gray-500">
          <Lock className="h-3.5 w-3.5" aria-hidden />
          Private client project
        </span>
      )}
    </div>
  );
}

function Stack({ project }: { project: Project }) {
  return (
    <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Tech stack">
      {project.techStack?.map((tech) => (
        <li key={tech} className="pill">
          {tech}
        </li>
      ))}
    </ul>
  );
}

function ProjectCard({ project, featured = false, flip = false, index = 0 }: ProjectCardProps) {
  if (featured) {
    return (
      <SpotlightCard innerClassName="p-3 sm:p-4">
        <div className={`grid items-center gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-10 ${flip ? 'lg:[&>*:first-child]:order-2' : ''}`}>
          <TiltFrame className="aspect-[16/10] w-full">
            <div className="relative h-full w-full overflow-hidden rounded-xl border border-line bg-surface-2">
              <Preview project={project} sizes="(min-width: 1152px) 620px, (min-width: 1024px) 55vw, 100vw" />
            </div>
          </TiltFrame>
          <div className="px-2 pb-4 lg:px-0 lg:py-6 lg:pr-4">
            <p className="font-mono text-[11px] text-gray-500">
              <span className="text-primary-600 dark:text-primary-400">{String(index + 1).padStart(2, '0')}</span> · featured
            </p>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{project.title}</h3>
            <p className="mt-3 leading-relaxed text-muted">{project.description}</p>
            <Stack project={project} />
            <Actions project={project} />
          </div>
        </div>
      </SpotlightCard>
    );
  }

  return (
    <SpotlightCard className="h-full" innerClassName="flex h-full flex-col p-3">
      <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-line bg-surface-2">
        <Preview project={project} sizes="(min-width: 1152px) 540px, (min-width: 640px) 50vw, 100vw" />
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-5">
        <p className="font-mono text-[11px] text-gray-500">{String(index + 1).padStart(2, '0')}</p>
        <h3 className="mt-2 text-lg font-semibold tracking-tight text-fg">{project.title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{project.description}</p>
        <Stack project={project} />
        <Actions project={project} />
      </div>
    </SpotlightCard>
  );
}

export default ProjectCard;
