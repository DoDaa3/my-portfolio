'use client';

import { useState, useEffect, type MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { Search } from 'lucide-react';
import DarkModeToggle from './DarkModeToggle';
import { openCommandMenu } from '@/lib/events';

const navLinks = [
  { label: 'Home', href: '#hero' },
  { label: 'About', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Testimonials', href: '#testimonials' },
  { label: 'Contact', href: '#contact' },
];

function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  // Highlight the link of the section in the middle of the screen
  useEffect(() => {
    if (pathname !== '/') {
      setActiveSection(null);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(`#${entry.target.id}`);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    navLinks.forEach((link) => {
      const el = document.querySelector(link.href);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    // Check right away too: after a reload the browser restores the scroll position
    // without firing a scroll event, which left the nav transparent mid-page
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock body scroll when menu is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setIsOpen(false);
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView();
    } else {
      // On other pages (e.g. a case study), go back to that section on the home page
      router.push(`/${href}`);
    }
  };

  return (
    <>
      <nav className="fixed left-0 right-0 top-0 z-50 px-3 pt-3 sm:px-4">
        <div
          className={`mx-auto flex h-14 max-w-6xl items-center justify-between rounded-2xl px-3 transition-all duration-300 sm:px-4 ${
            scrolled ? 'glass shadow-lg shadow-black/5 dark:shadow-black/30' : 'border border-transparent'
          }`}
        >
          {/* Logo */}
          <Link href="/" className="z-50 flex items-center gap-2 whitespace-nowrap font-mono text-sm font-medium text-fg">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-fg text-[11px] font-semibold text-canvas">OA</span>
            <span className="hidden sm:inline">
              omar<span className="text-primary-500">.</span>amine
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden items-center gap-1 lg:flex">
            {navLinks.slice(1).map((link) => {
              const active = activeSection === link.href;
              return (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  aria-current={active ? 'true' : undefined}
                  className={`relative rounded-lg px-3 py-1.5 text-sm transition-colors ${active ? 'text-fg' : 'text-muted hover:text-fg'}`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-lg bg-surface-2 ring-1 ring-line"
                      transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                    />
                  )}
                  <span className="relative">{link.label}</span>
                </a>
              );
            })}
          </div>

          <div className="z-50 flex items-center gap-2">
            <button
              type="button"
              onClick={openCommandMenu}
              className="hidden h-9 items-center gap-2 rounded-lg border border-line px-2.5 text-xs text-muted transition-colors hover:bg-surface-2 hover:text-fg sm:flex"
              aria-label="Open command menu"
            >
              <Search className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden md:inline">Search</span>
              <span className="flex items-center gap-0.5">
                <span className="kbd">⌘</span>
                <span className="kbd">K</span>
              </span>
            </button>
            <a
              href="/Omar-Amine-CV.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-9 items-center rounded-lg bg-fg px-3.5 text-sm font-medium text-canvas transition-colors hover:bg-fg/90 lg:inline-flex"
            >
              Resume
            </a>
            <DarkModeToggle />

            {/* Mobile menu button */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="relative grid h-9 w-9 place-items-center rounded-lg border border-line text-fg transition-colors hover:bg-surface-2 lg:hidden"
              aria-label="Toggle menu"
              aria-expanded={isOpen}
            >
              <div className="flex h-3.5 w-4 flex-col justify-between">
                <span
                  className={`block h-px w-full origin-center rounded-full bg-current transition-all duration-300 ${
                    isOpen ? 'translate-y-[6.5px] rotate-45' : ''
                  }`}
                />
                <span className={`block h-px w-full rounded-full bg-current transition-all duration-300 ${isOpen ? 'scale-x-0 opacity-0' : ''}`} />
                <span
                  className={`block h-px w-full origin-center rounded-full bg-current transition-all duration-300 ${
                    isOpen ? '-translate-y-[6.5px] -rotate-45' : ''
                  }`}
                />
              </div>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile fullscreen overlay. Kept outside <nav>: the nav gets backdrop-blur when
          scrolled, and a backdrop-filter traps fixed children inside the nav's box */}
      <div
        className={`lg:hidden fixed inset-0 z-[45] transition-all duration-400 ${
          isOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Backdrop */}
        <div
          className={`absolute inset-0 bg-canvas/95 backdrop-blur-lg transition-opacity duration-300 ${
            isOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setIsOpen(false)}
        />

        {/* Links */}
        <div className="relative z-10 flex flex-col items-center justify-center h-full gap-2">
          {navLinks.map((link, i) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="px-8 py-3 text-2xl font-semibold tracking-tight text-fg transition-colors hover:text-primary-500"
              style={{
                opacity: isOpen ? 1 : 0,
                transform: isOpen ? 'translateY(0)' : 'translateY(20px)',
                transition: `opacity 0.3s ease ${isOpen ? 100 + i * 80 : 0}ms, transform 0.3s ease ${isOpen ? 100 + i * 80 : 0}ms, color 0.2s`,
              }}
            >
              {link.label}
            </a>
          ))}
          <a
            href="/Omar-Amine-CV.pdf"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setIsOpen(false)}
            className="btn-primary mt-4 px-8 py-3 text-base"
            style={{
              opacity: isOpen ? 1 : 0,
              transform: isOpen ? 'translateY(0)' : 'translateY(20px)',
              transition: `opacity 0.3s ease ${isOpen ? 100 + navLinks.length * 80 : 0}ms, transform 0.3s ease ${isOpen ? 100 + navLinks.length * 80 : 0}ms`,
            }}
          >
            Resume
          </a>
        </div>
      </div>
    </>
  );
}

export default Navbar;
