import type { Metadata } from 'next';
import Link from 'next/link';
import CodeField from '@/components/ui/CodeField';

export const metadata: Metadata = { title: 'Page not found | Omar Amine' };

export default function NotFound() {
  return (
    <section className="relative flex min-h-[80vh] items-center overflow-hidden px-4 pb-16 pt-32 sm:px-6 lg:px-8">
      <div aria-hidden className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_60%,transparent)]">
        <CodeField />
      </div>
      <div className="container-max relative w-full">
        <p className="font-mono text-sm sm:text-base">
          <span className="bg-signal px-1.5 py-0.5 text-midnight">404</span>
        </p>
        <h1 className="mt-6 text-5xl font-semibold leading-[1.02] tracking-[-0.04em] text-fg sm:text-7xl">Page not found</h1>
        <p className="mt-5 max-w-[40ch] text-xl text-muted">The page you’re looking for doesn’t exist or has moved.</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link href="/" className="btn-primary">
            Back to home
          </Link>
          <Link href="/#projects" className="btn-ghost bg-canvas/60">
            See my projects
          </Link>
        </div>
      </div>
    </section>
  );
}
