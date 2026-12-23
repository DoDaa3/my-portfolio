import Image from 'next/image';
import { ArrowUpRight, GitMerge } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import Reveal from '@/components/ui/Reveal';
import { LinkedinIcon } from '@/components/ui/BrandIcons';
import { profile, testimonials, type Testimonial } from '@/lib/profile';
import type { ReactNode } from 'react';

// The words in each recommendation worth a highlighter, matched against the quote
const HIGHLIGHTS = [
  'clean, well-crafted interfaces',
  'suggests valuable improvements',
  'technically strong, detail-oriented, and highly collaborative',
  'clean, efficient code',
];

const K = ({ children }: { children: ReactNode }) => <span className="text-primary-600 dark:text-primary-400">{children}</span>;
const D = ({ children }: { children: ReactNode }) => <span className="text-muted">{children}</span>;

// The code under review. Each recommendation is a comment on the line it talks about
const LINES: ReactNode[] = [
  <><K>export async function</K> ship<D>(</D>design<D>: Figma, </D>team<D>: Team) {'{'}</D></>,
  <>{'  '}<K>const</K> ui <D>=</D> <K>await</K> omar.build<D>(</D>design<D>);</D></>,
  <>{'  '}<K>await</K> team.review<D>(</D>ui<D>);</D></>,
  <>{'  '}<K>return</K> team.deploy<D>(</D>ui<D>);</D></>,
  <D key="end">{'}'}</D>,
];
const COMMENT_AFTER = [1, 2];

function Testimonials() {
  return (
    <section id="testimonials" className="section-padding">
      <div className="container-max">
        <SectionHeading title="What people say" command="gh pr view omar --comments" />

        <div className="overflow-hidden rounded-xl bg-surface ring-1 ring-line">
          {LINES.map((line, i) => (
            <div key={i}>
              <pre
                aria-hidden
                className={`flex whitespace-pre-wrap px-4 py-1.5 font-mono text-[13px] leading-6 text-fg sm:px-8 sm:py-2 sm:text-base sm:leading-6 ${i === 0 ? 'mt-5' : ''} ${COMMENT_AFTER.includes(i) ? 'bg-primary-500/20' : ''}`}
              >
                <span className="mr-5 w-5 shrink-0 select-none text-right text-muted sm:mr-8">{i + 14}</span>
                <code className="min-w-0">{line}</code>
              </pre>
              {COMMENT_AFTER.includes(i) && testimonials[COMMENT_AFTER.indexOf(i)] && (
                <Review testimonial={testimonials[COMMENT_AFTER.indexOf(i)]} />
              )}
            </div>
          ))}

          <div className="mt-5 flex flex-col gap-5 bg-surface-2 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p className="flex items-start gap-3 text-fg">
              <GitMerge className="mt-0.5 h-5 w-5 shrink-0 text-signal-ink" aria-hidden />
              <span>
                {testimonials.length} of {testimonials.length} reviewers recommend Omar. No conflicts with your team.
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-fg underline-offset-4 hover:underline">
                See all on LinkedIn
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </a>
              <a href="#contact" className="btn-primary">
                Merge into your team
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Review({ testimonial }: { testimonial: Testimonial }) {
  const pattern = new RegExp(`(${HIGHLIGHTS.join('|')})`);
  return (
    <Reveal className="px-4 py-4 sm:py-6 sm:pl-[5.25rem] sm:pr-8">
      <figure className="rounded-lg bg-canvas p-5 ring-1 ring-line sm:p-8">
        <blockquote className="max-w-[60ch] text-xl font-medium leading-relaxed tracking-tight text-fg sm:text-2xl sm:leading-relaxed" style={{ textWrap: 'pretty' }}>
          {testimonial.quote.split(pattern).map((part, i) =>
            HIGHLIGHTS.includes(part) ? (
              <mark key={i} className="box-decoration-clone rounded-[3px] bg-signal px-1 text-midnight">
                {part}
              </mark>
            ) : (
              part
            )
          )}
        </blockquote>
        <figcaption className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          {testimonial.avatar && (
            <Image src={testimonial.avatar} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" />
          )}
          <span className="min-w-0 flex-1 basis-52">
            <span className="block font-semibold text-fg">{testimonial.name}</span>
            <span className="block text-sm text-muted">
              {testimonial.role}, {testimonial.company}
            </span>
          </span>
          <a
            href={testimonial.linkedIn}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm text-muted underline-offset-4 hover:text-fg hover:underline"
          >
            <LinkedinIcon className="h-3.5 w-3.5" />
            Recommended on LinkedIn{testimonial.date && `, ${testimonial.date}`}
          </a>
        </figcaption>
      </figure>
    </Reveal>
  );
}

export default Testimonials;
