'use client';

import Image from 'next/image';
import { MapPin, Rocket, Sparkles } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import SpotlightCard from '@/components/ui/SpotlightCard';
import CountUp from '@/components/ui/CountUp';
import Reveal from '@/components/ui/Reveal';

const stats = [
  { value: 3, suffix: '+', label: 'Years Experience' },
  { value: 10, suffix: '+', label: 'Projects Completed' },
  { value: 5, suffix: '+', label: 'Happy Clients' },
  { value: 2, suffix: '+', label: 'Open Source' },
];

function About() {
  return (
    <section id="about" className="section-padding">
      <div className="container-max">
        <SectionHeading
          index="01"
          label="about"
          title={
            <>
              About <span className="text-muted">Me</span>
            </>
          }
        />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          {/* Portrait */}
          <Reveal className="col-span-2 sm:col-span-1 lg:col-span-2 lg:row-span-2">
            <SpotlightCard className="h-full" innerClassName="min-h-[340px]">
              <Image
                src="/images/profile.png"
                alt="Omar Amine"
                fill
                sizes="(min-width: 1024px) 370px, (min-width: 640px) 50vw, 100vw"
                className="object-cover object-[center_20%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 pt-16">
                <p className="flex items-center gap-1.5 font-mono text-[11px] text-white/80">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  Casablanca, Morocco
                </p>
              </div>
            </SpotlightCard>
          </Reveal>

          {/* Bio */}
          <Reveal className="col-span-2 sm:col-span-1 lg:col-span-4" delay={0.05}>
            <SpotlightCard className="h-full" innerClassName="p-6 sm:p-8">
              <p className="eyebrow mb-4">// bio</p>
              <h3 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
                A frontend engineer based in Casablanca, Morocco
              </h3>
              <div className="mt-4 grid gap-4 text-muted leading-relaxed lg:grid-cols-2">
                <p>
                  I&apos;m a frontend engineer with 3+ years of experience building modern web applications. I specialize in
                  React.js, Next.js, and Tailwind CSS — turning Figma designs into responsive, accessible, and performant
                  interfaces.
                </p>
                <p>
                  I&apos;ve worked on diverse projects — from healthcare platforms and content creation tools to nonprofit
                  websites and Slack bot dashboards. Whether full-time or freelance, I focus on writing clean code and
                  delivering great user experiences.
                </p>
              </div>
            </SpotlightCard>
          </Reveal>

          {/* Stats */}
          {stats.map((stat, i) => (
            <Reveal key={stat.label} delay={0.08 + i * 0.05}>
              <StatCard {...stat} />
            </Reveal>
          ))}
        </div>

        {/* Now */}
        <Reveal className="mt-4" delay={0.1}>
          <SpotlightCard innerClassName="p-5 sm:p-6">
            <div className="flex flex-col gap-4 font-mono text-xs sm:flex-row sm:items-center sm:gap-8">
              <span className="text-gray-500">$ now</span>
              <span className="flex items-center gap-2 text-muted">
                <Sparkles className="h-3.5 w-3.5 text-primary-500" aria-hidden />
                Frontend Engineer at <span className="text-fg">UMMATY</span>
              </span>
              <span className="flex items-center gap-2 text-muted">
                <Rocket className="h-3.5 w-3.5 text-syntax" aria-hidden />
                Founder of <span className="text-fg">Liftlisted</span>
              </span>
              <span className="flex items-center gap-2 text-muted sm:ml-auto">
                <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
                Open to new opportunities
              </span>
            </div>
          </SpotlightCard>
        </Reveal>
      </div>
    </section>
  );
}

function StatCard({ value, suffix, label }: { value: number; suffix: string; label: string }) {
  return (
    <SpotlightCard className="h-full" innerClassName="p-6">
      <p className="text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
        <CountUp value={value} suffix={suffix} />
      </p>
      <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-gray-500">{label}</p>
    </SpotlightCard>
  );
}

export default About;
