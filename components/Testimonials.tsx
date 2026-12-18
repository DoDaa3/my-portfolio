'use client';

import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import SpotlightCard from '@/components/ui/SpotlightCard';
import Reveal from '@/components/ui/Reveal';
import { LinkedinIcon } from '@/components/ui/BrandIcons';
import { profile, testimonials, type Testimonial } from '@/lib/profile';

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  const initials = testimonial.name
    .split(' ')
    .map((n) => n[0])
    .join('');

  return (
    <SpotlightCard className="h-full" innerClassName="flex h-full flex-col p-6 sm:p-8">
      <span aria-hidden className="font-serif text-6xl leading-none text-primary-500/40 select-none">
        &ldquo;
      </span>
      <blockquote className="-mt-4 flex-1 text-[15px] leading-relaxed text-fg/90 sm:text-base" style={{ textWrap: 'pretty' }}>
        {testimonial.quote}
      </blockquote>

      <div className="mt-8 flex items-center gap-4 border-t border-line pt-6">
        {testimonial.avatar ? (
          <Image
            src={testimonial.avatar}
            alt={testimonial.name}
            width={48}
            height={48}
            className="h-12 w-12 rounded-full object-cover ring-1 ring-line-strong"
          />
        ) : (
          <span className="grid h-12 w-12 place-items-center rounded-full bg-surface-2 font-semibold text-fg ring-1 ring-line-strong">
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-fg">{testimonial.name}</p>
          <p className="truncate text-sm text-muted">{testimonial.role}</p>
          <p className="truncate font-mono text-[11px] text-gray-500">{testimonial.company}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <a
          href={testimonial.linkedIn}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#0a66c2]/30 bg-[#0a66c2]/10 px-2.5 py-1 font-mono text-[11px] text-[#0a66c2] transition-colors hover:bg-[#0a66c2]/15 dark:text-[#70b5f9]"
        >
          <LinkedinIcon className="h-3 w-3" />
          Recommendation on LinkedIn
        </a>
        {testimonial.date && <span className="font-mono text-[11px] text-gray-500">{testimonial.date}</span>}
      </div>
    </SpotlightCard>
  );
}

function Testimonials() {
  return (
    <section id="testimonials" className="section-padding">
      <div className="container-max">
        <SectionHeading
          index="05"
          label="testimonials"
          title={
            <>
              What People <span className="text-muted">Say</span>
            </>
          }
        />

        <div className="grid gap-4 md:grid-cols-2">
          {testimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.06}>
              <TestimonialCard testimonial={t} />
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-8">
          <a
            href={profile.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 font-mono text-xs text-muted transition-colors hover:text-fg"
          >
            See all recommendations on LinkedIn
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

export default Testimonials;
