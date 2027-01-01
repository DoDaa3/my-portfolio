import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { caseStudies, getCaseStudy, type CaseStudyImage } from '@/lib/caseStudies';
import { orderProjects } from '@/lib/projectOrder';
import { OG_IMAGE, SITE_NAME } from '@/lib/site';
import YouTubeSegment from '@/components/YouTubeSegment';
import CaseHero from '@/components/case-study/CaseHero';
import FeatureRun from '@/components/case-study/FeatureRun';
import Walkthrough from '@/components/case-study/Walkthrough';
import CodeField from '@/components/ui/CodeField';
import GlyphImage from '@/components/ui/GlyphImage';
import Reveal from '@/components/ui/Reveal';
import SectionHeading from '@/components/ui/SectionHeading';

interface PageProps {
  params: Promise<{ slug: string }>;
}

const COVER_CELL = { w: 8, h: 14, font: 12 };
const SHOT_CELL = { w: 7, h: 12, font: 10.5 };

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map((study) => ({ slug: study.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const study = getCaseStudy((await params).slug);
  if (!study) return {};

  const title = `${study.title} Case Study | ${SITE_NAME}`;
  return {
    title,
    description: study.tagline,
    alternates: { canonical: `/projects/${study.slug}` },
    openGraph: {
      type: 'article',
      url: `/projects/${study.slug}`,
      siteName: SITE_NAME,
      title,
      description: study.tagline,
      images: [{ url: OG_IMAGE, width: 1200, height: 630 }],
    },
    twitter: { card: 'summary_large_image', title, description: study.tagline, images: [OG_IMAGE] },
  };
}

/** One screenshot per row, except phone screenshots that follow each other: those pair up */
function galleryRows(gallery: CaseStudyImage[]) {
  const rows: CaseStudyImage[][] = [];
  for (const image of gallery) {
    const last = rows.at(-1);
    if (image.portrait && last?.length === 1 && last[0].portrait) last.push(image);
    else rows.push([image]);
  }
  return rows;
}

/** A screenshot that compiles out of its own characters when it scrolls into view */
function Shot({ image, paired }: { image: CaseStudyImage; paired?: boolean }) {
  // The caption stays next to the image, whatever its width
  const [width, columns] = image.portrait
    ? ['max-w-sm', paired ? '' : 'lg:grid-cols-[24rem_15rem]']
    : image.narrow
      ? ['max-w-2xl', 'lg:grid-cols-[42rem_15rem]']
      : ['max-w-5xl', 'lg:grid-cols-[1fr_15rem]'];
  const file = image.src.split('/').pop();
  return (
    <figure className={`grid gap-x-10 gap-y-4 ${paired ? 'content-start' : 'lg:items-end'} ${columns}`}>
      <div className={`w-full ${width}`} style={{ aspectRatio: `${image.width} / ${image.height}` }}>
        <GlyphImage
          src={image.src}
          alt={image.alt}
          sizes={image.portrait ? '384px' : image.narrow ? '(min-width: 720px) 672px, 100vw' : '(min-width: 1080px) 940px, 100vw'}
          look="screen"
          cell={SHOT_CELL}
          start="picture"
          compileOnView
          lens={0}
          original={image.pixelArt}
          className="h-full w-full rounded-lg bg-[#0b1636] shadow-xl shadow-midnight/20 ring-1 ring-line-strong"
        />
      </div>
      <figcaption className="max-w-[52ch] border-t border-line pt-3 text-muted">
        <span aria-hidden className="mb-1 block truncate font-mono text-xs text-fg">
          {file}
        </span>
        {image.caption}
      </figcaption>
    </figure>
  );
}

export default async function CaseStudyPage({ params }: PageProps) {
  const study = getCaseStudy((await params).slug);
  if (!study) notFound();

  const ordered = orderProjects(caseStudies);
  const nextStudy = ordered[(ordered.indexOf(study) + 1) % ordered.length];
  const shipped = study.nextHeading === 'Outcome';

  return (
    <article>
      <CaseHero
        slug={study.slug}
        title={study.title}
        tagline={study.tagline}
        meta={study.meta}
        stack={study.stack}
        liveUrl={study.liveUrl}
        githubUrl={study.githubUrl}
      />

      {study.cover && (
        <figure className="px-4 sm:px-6 lg:px-8">
          <div className="container-max" style={{ aspectRatio: `${study.cover.width} / ${study.cover.height}` }}>
            <GlyphImage
              src={study.cover.src}
              alt={study.cover.alt}
              sizes="(min-width: 1280px) 1216px, 100vw"
              look="screen"
              cell={COVER_CELL}
              start="picture"
              compileOnView
              eager
              lens={120}
              original={study.cover.pixelArt}
              className="h-full w-full rounded-xl bg-[#0b1636] shadow-2xl shadow-midnight/30 ring-1 ring-line-strong"
            />
          </div>
          {study.cover.caption && <figcaption className="container-max mt-4 text-muted">{study.cover.caption}</figcaption>}
        </figure>
      )}

      <section className="section-padding">
        <div className="container-max">
          <SectionHeading title="Overview" command="cat README.md" />
          <Reveal className="grid gap-x-16 gap-y-6 lg:grid-cols-[7fr_5fr]">
            {study.overview.map((paragraph, i) => (
              <p
                key={paragraph}
                className={i === 0 ? 'text-2xl font-medium leading-snug tracking-tight text-fg sm:text-[1.75rem]' : 'text-lg leading-relaxed text-muted'}
                style={{ textWrap: 'pretty' }}
              >
                {paragraph}
              </p>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section-padding !pt-0">
        <div className="container-max">
          <SectionHeading title="What it does" command="npm run features" />
          <FeatureRun features={study.features} />
        </div>
      </section>

      {study.video && (
        <section className="section-padding !pt-0">
          <div className="container-max">
            <SectionHeading title="See it in action" command="npm run demo" />
            <figure>
              <div className="aspect-video overflow-hidden rounded-xl bg-black shadow-2xl shadow-midnight/30 ring-1 ring-line-strong">
                {study.video.youtubeId ? (
                  <YouTubeSegment youtubeId={study.video.youtubeId} start={study.video.start} end={study.video.end} title={study.video.title} />
                ) : (
                  <video src={study.video.src} poster={study.video.poster} controls preload="none" playsInline aria-label={study.video.title} className="h-full w-full" />
                )}
              </div>
              <figcaption className="mt-4 text-muted">
                {study.video.caption}
                {study.video.youtubeId && (
                  <>
                    {' '}
                    <a
                      href={`https://youtu.be/${study.video.youtubeId}${study.video.start ? `?t=${Math.floor(study.video.start)}` : ''}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-fg underline decoration-primary-500 decoration-2 underline-offset-4 hover:text-signal-ink"
                    >
                      Watch on YouTube
                    </a>
                  </>
                )}
              </figcaption>
            </figure>
          </div>
        </section>
      )}

      <section className="section-padding !pt-0">
        <div className="container-max">
          <SectionHeading title={study.decisionsHeading ?? 'How I built it'} command={study.program.command ?? `node --inspect-brk ${study.program.file}`} />
          <Walkthrough decisions={study.decisions} program={study.program} />
        </div>
      </section>

      {/* Every project gets one blue screen, and it's the hardest part */}
      <section className="blue-screen relative overflow-hidden bg-canvas px-4 py-24 text-fg sm:px-6 sm:py-32 lg:px-8">
        <CodeField className="[mask-image:linear-gradient(to_right,rgb(0_0_0/0.35)_40%,black)]" />
        <div className="container-max relative">
          <p className="font-mono text-sm sm:text-base">
            <span className="bg-signal px-1.5 py-0.5 text-midnight">The hardest part</span>
          </p>
          <h2 className="mt-6 max-w-[18ch] text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-6xl" style={{ textWrap: 'balance' }}>
            {study.challenge.title}
          </h2>
          <div className="mt-10 grid gap-x-16 gap-y-6 text-lg leading-relaxed text-white/90 md:grid-cols-2">
            {study.challenge.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      {study.gallery.length > 0 && (
        <section className="section-padding">
          <div className="container-max">
            <SectionHeading title="Screens" command="open ./screenshots" />
            <div className="space-y-20">
              {galleryRows(study.gallery).map((row) =>
                row.length === 1 ? (
                  <Shot key={row[0].src} image={row[0]} />
                ) : (
                  <div key={row[0].src} className="grid gap-x-10 gap-y-20 sm:max-w-[50.5rem] sm:grid-cols-2">
                    {row.map((image) => (
                      <Shot key={image.src} image={image} paired />
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        </section>
      )}

      <section className={`section-padding ${study.gallery.length > 0 ? '!pt-0' : ''}`}>
        <div className="container-max">
          <SectionHeading title={study.nextHeading ?? "What's next"} command={shipped ? 'npm run deploy' : 'grep -r "TODO" .'} />
          <ul className="max-w-4xl">
            {study.next.map((item) => (
              <li key={item} className="flex gap-4 border-t border-line py-5 text-xl font-medium leading-snug tracking-tight text-fg sm:gap-6 sm:text-2xl">
                <span aria-hidden className="mt-[0.2em] shrink-0 font-mono text-sm text-signal-ink sm:text-base">
                  {shipped ? '✓' : '// TODO'}
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {nextStudy !== study && nextStudy.cover && (
        <Link href={`/projects/${nextStudy.slug}`} className="group relative block overflow-hidden bg-[#0b1636] text-white">
          {/* The next project is still source code. Pointing at it compiles a preview */}
          <GlyphImage
            src={nextStudy.cover.src}
            alt=""
            sizes="100vw"
            look="screen"
            position="left top"
            cell={COVER_CELL}
            start="code"
            lens={190}
            className="h-[60vh] min-h-[22rem] w-full"
          />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight via-midnight/60 to-transparent" />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
            <span className="container-max flex items-end justify-between gap-6">
              <span>
                <span className="block text-lg text-primary-200">Next case study</span>
                <span className="mt-2 block text-5xl font-semibold tracking-[-0.04em] transition-colors group-hover:text-[#ffbe42] sm:text-7xl">{nextStudy.title}</span>
              </span>
              <ArrowRight className="mb-2 h-10 w-10 shrink-0 transition-transform group-hover:translate-x-2 sm:h-14 sm:w-14" aria-hidden />
            </span>
          </span>
        </Link>
      )}
    </article>
  );
}
