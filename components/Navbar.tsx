'use client';

import { useState, useEffect, useRef, type MouseEvent, type ComponentType } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { ArrowUpRight, Check, Copy, FileText, Search, Sparkles } from 'lucide-react';
import DarkModeToggle from './DarkModeToggle';
import { openChat, openCommandMenu } from '@/lib/events';
import { GithubIcon, LinkedinIcon, XIcon } from '@/components/ui/BrandIcons';
import { profile } from '@/lib/profile';

const navLinks = [
  { label: 'Home', href: '#hero' },
  { label: 'About', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Testimonials', href: '#testimonials' },
  { label: 'Contact', href: '#contact' },
];

const socialLinks = [
  { name: 'GitHub', url: profile.links.github, Icon: GithubIcon },
  { name: 'LinkedIn', url: profile.links.linkedin, Icon: LinkedinIcon },
  { name: 'X', url: profile.links.x, Icon: XIcon },
];

const item: Variants = {
  open: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 400, damping: 32 } },
  closed: { opacity: 0, y: 14, transition: { duration: 0.15 } },
};

type QuickActionProps = {
  label: string;
  hint?: string;
  Icon: ComponentType<{ className?: string }>;
  onClick: () => void;
  href?: string;
};

function QuickAction({ label, hint, Icon, onClick, href }: QuickActionProps) {
  const cls =
    'glass group flex flex-col items-start gap-3 rounded-xl p-3 text-left transition-colors hover:border-primary-500/40 active:scale-[0.98]';
  const inner = (
    <>
      <span className="flex w-full items-center justify-between">
        <Icon className="h-4 w-4 text-primary-500" aria-hidden />
        {hint && <span className="font-mono text-[10px] text-muted">{hint}</span>}
      </span>
      <span className="text-sm font-medium text-fg">{label}</span>
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={cls}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const wasOpen = useRef(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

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

  // Lock body scroll, close on Escape, and move focus into / back out of the menu
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    if (isOpen) {
      wasOpen.current = true;
      requestAnimationFrame(() => firstLinkRef.current?.focus({ preventScroll: true }));
    } else if (wasOpen.current) {
      wasOpen.current = false;
      toggleRef.current?.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
      if (e.key !== 'Tab') return;
      // Keep Tab inside the menu and the nav bar above it (logo, theme, close)
      const nodes = [
        ...document.querySelectorAll<HTMLElement>('nav a, nav button, #mobile-menu a, #mobile-menu button'),
      ].filter((el) => el.offsetParent !== null);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!nodes.includes(document.activeElement as HTMLElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    if (isOpen) window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  // Close the menu if the screen grows past the mobile breakpoint
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => mq.matches && setIsOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setIsOpen(false);
    const el = document.querySelector(href);
    if (el) {
      // Release the menu's scroll lock first, or the scroll gets cut short
      document.body.style.overflow = '';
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
          className={`mx-auto flex h-14 max-w-[76rem] items-center justify-between rounded-2xl px-3 transition-all duration-300 sm:px-4 ${
            scrolled ? 'glass shadow-lg shadow-black/5 dark:shadow-black/30' : 'border border-transparent'
          }`}
        >
          {/* Logo */}
          <Link
            href="/"
            className="z-50 whitespace-nowrap text-xl font-bold text-primary-600 transition-colors hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
          >
            &lt;Omar /&gt;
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
              className="hidden h-9 items-center rounded-lg bg-primary-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-500 lg:inline-flex"
            >
              Resume
            </a>
            <DarkModeToggle />

            {/* Mobile menu button */}
            <button
              ref={toggleRef}
              onClick={() => setIsOpen(!isOpen)}
              aria-controls="mobile-menu"
              className="relative grid h-9 w-9 place-items-center rounded-lg border border-line text-fg transition-colors hover:bg-surface-2 lg:hidden"
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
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

      {/* Mobile menu. Kept outside <nav>: the nav gets backdrop-blur when scrolled,
          and a backdrop-filter traps fixed children inside the nav's box */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            className="fixed inset-0 z-[45] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2, delay: 0.1 } }}
            transition={{ duration: 0.25 }}
          >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-canvas/90 backdrop-blur-xl" onClick={() => setIsOpen(false)} />
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-500/20 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-signal/10 blur-3xl" />

            <motion.div
              className="pointer-events-none relative flex h-full flex-col overflow-y-auto px-4 pb-6 pt-20 sm:px-6 [&>*]:pointer-events-auto"
              initial="closed"
              animate="open"
              exit="closed"
              variants={{
                open: { transition: { staggerChildren: 0.045, delayChildren: 0.05 } },
                closed: { transition: { staggerChildren: 0.02, staggerDirection: -1 } },
              }}
            >
              {/* Header line */}
              <motion.div
                variants={item}
                className="mb-3 flex items-center justify-between font-mono text-[11px] text-muted"
              >
                <span>
                  <span className="text-primary-500">~/omar</span>/navigate
                </span>
                <span>{navLinks.length} sections</span>
              </motion.div>

              {/* Links */}
              <nav aria-label="Sections" className="glass overflow-hidden rounded-2xl">
                <ul className="divide-y divide-line">
                  {navLinks.map((link, i) => {
                    const active = activeSection === link.href;
                    return (
                      <motion.li key={link.label} variants={item}>
                        <a
                          ref={i === 0 ? firstLinkRef : undefined}
                          href={link.href}
                          onClick={(e) => handleNavClick(e, link.href)}
                          aria-current={active ? 'true' : undefined}
                          className={`group relative flex items-center gap-4 px-4 py-3.5 transition-colors active:bg-surface-2 ${
                            active ? 'bg-primary-500/[0.06]' : 'hover:bg-surface-2/60'
                          }`}
                        >
                          {active && (
                            <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary-500" />
                          )}
                          <span className={`w-6 font-mono text-xs tabular-nums ${active ? 'text-primary-500' : 'text-muted'}`}>
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span className={`flex-1 text-xl font-semibold tracking-tight ${active ? 'text-fg' : 'text-fg/90'}`}>
                            {link.label}
                          </span>
                          {active && (
                            <span className="rounded-md border border-primary-500/30 px-1.5 py-0.5 font-mono text-[10px] text-primary-500">
                              here
                            </span>
                          )}
                          <ArrowUpRight
                            aria-hidden
                            className="h-4 w-4 text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg"
                          />
                        </a>
                      </motion.li>
                    );
                  })}
                </ul>
              </nav>

              {/* Quick actions */}
              <motion.div variants={item} className="mt-3 grid grid-cols-3 gap-2">
                <QuickAction
                  label="Search"
                  hint="⌘K"
                  Icon={Search}
                  onClick={() => {
                    setIsOpen(false);
                    openCommandMenu();
                  }}
                />
                <QuickAction
                  label="Ask my AI"
                  Icon={Sparkles}
                  onClick={() => {
                    setIsOpen(false);
                    openChat();
                  }}
                />
                <QuickAction label="Resume" hint="PDF" Icon={FileText} href="/Omar-Amine-CV.pdf" onClick={() => setIsOpen(false)} />
              </motion.div>

              {/* Footer: status, email, socials */}
              <motion.div variants={item} className="mt-auto pt-6">
                <div className="glass flex items-center justify-between gap-3 rounded-2xl p-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-xs text-muted">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-500 opacity-60 motion-reduce:animate-none" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-500" />
                      </span>
                      Open to new opportunities
                    </p>
                    <button
                      type="button"
                      onClick={copyEmail}
                      className="mt-1 flex max-w-full items-center gap-1.5 font-mono text-xs text-fg transition-colors hover:text-primary-500"
                      aria-label="Copy email address"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 shrink-0 text-primary-500" aria-hidden /> : <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden />}
                      <span className="truncate">{copied ? 'Copied!' : profile.email}</span>
                    </button>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {socialLinks.map(({ name, url, Icon }) => (
                      <a
                        key={name}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={name}
                        className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                      >
                        <Icon className="h-4 w-4" />
                      </a>
                    ))}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;
