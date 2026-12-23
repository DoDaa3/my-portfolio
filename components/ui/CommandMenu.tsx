'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Briefcase,
  Code2,
  Copy,
  Check,
  FileDown,
  FolderGit2,
  Home,
  Layers,
  Mail,
  MessageSquareQuote,
  Moon,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { track } from '@/lib/clarity';
import { profile } from '@/lib/profile';
import { GithubIcon, LinkedinIcon } from './BrandIcons';
import { OPEN_COMMAND_MENU_EVENT, openChat } from '@/lib/events';
import { useTheme } from '@/components/ThemeProvider';

interface Command {
  id: string;
  group: 'Navigate' | 'Actions' | 'Links';
  label: string;
  hint?: string;
  icon: ReactNode;
  keywords?: string;
  run: () => void | 'keep-open';
}

const SECTIONS: { id: string; label: string; icon: ReactNode }[] = [
  { id: 'hero', label: 'Home', icon: <Home /> },
  { id: 'about', label: 'About', icon: <User /> },
  { id: 'experience', label: 'Experience', icon: <Briefcase /> },
  { id: 'skills', label: 'Skills', icon: <Layers /> },
  { id: 'projects', label: 'Projects', icon: <FolderGit2 /> },
  { id: 'testimonials', label: 'Testimonials', icon: <MessageSquareQuote /> },
  { id: 'contact', label: 'Contact', icon: <Mail /> },
];

const isTyping = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
};

/** ⌘K / Ctrl+K or "/" palette: jump to a section, copy the email, open the AI chat and more. */
export default function CommandMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const { toggleDarkMode } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const show = useCallback(() => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setActive(0);
    setCopied(false);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    // Give focus back to whatever had it before the menu opened
    requestAnimationFrame(() => returnFocus.current?.focus?.());
  }, []);

  // Global shortcuts, plus an event other components use to open the menu
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) close();
        else show();
      } else if (e.key === '/' && !open && !isTyping(e.target)) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_COMMAND_MENU_EVENT, show);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_COMMAND_MENU_EVENT, show);
    };
  }, [open, show, close]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const commands = useMemo<Command[]>(() => {
    const goTo = (id: string) => () => {
      const el = pathname === '/' ? document.getElementById(id) : null;
      if (el) el.scrollIntoView();
      else router.push(id === 'hero' ? '/' : `/#${id}`);
    };
    return [
      ...SECTIONS.map((s) => ({
        id: `go-${s.id}`,
        group: 'Navigate' as const,
        label: s.label,
        icon: s.icon,
        run: goTo(s.id),
      })),
      {
        id: 'copy-email',
        group: 'Actions',
        label: copied ? 'Email copied to clipboard' : 'Copy email address',
        hint: profile.email,
        icon: copied ? <Check /> : <Copy />,
        keywords: 'contact mail',
        run: () => {
          navigator.clipboard?.writeText(profile.email).then(
            () => {
              setCopied(true);
              setTimeout(close, 900);
            },
            () => {
              window.location.href = `mailto:${profile.email}`;
            }
          );
          return 'keep-open';
        },
      },
      {
        id: 'ask-ai',
        group: 'Actions',
        label: 'Ask my AI about Omar',
        icon: <Sparkles />,
        keywords: 'chat assistant question',
        run: () => openChat(),
      },
      {
        id: 'cv',
        group: 'Actions',
        label: 'Download CV',
        hint: 'PDF',
        icon: <FileDown />,
        keywords: 'resume',
        run: () => {
          const a = document.createElement('a');
          a.href = '/Omar-Amine-CV.pdf';
          a.download = 'Omar-Amine-CV.pdf';
          a.click();
          track('cv_opened');
        },
      },
      {
        id: 'theme',
        group: 'Actions',
        label: 'Toggle light / dark theme',
        icon: <Moon />,
        keywords: 'dark mode appearance',
        run: () => toggleDarkMode(),
      },
      {
        id: 'github',
        group: 'Links',
        label: 'GitHub',
        hint: 'github.com/DoDaa3',
        icon: <GithubIcon />,
        run: () => {
          window.open(profile.links.github, '_blank', 'noopener,noreferrer');
        },
      },
      {
        id: 'linkedin',
        group: 'Links',
        label: 'LinkedIn',
        icon: <LinkedinIcon />,
        run: () => {
          window.open(profile.links.linkedin, '_blank', 'noopener,noreferrer');
        },
      },
      {
        id: 'liftlisted',
        group: 'Links',
        label: 'Liftlisted case study',
        icon: <Code2 />,
        keywords: 'project saas',
        run: () => router.push('/projects/liftlisted'),
      },
    ];
  }, [copied, close, pathname, router, toggleDarkMode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => `${c.label} ${c.hint ?? ''} ${c.keywords ?? ''} ${c.group}`.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => setActive(0), [query]);

  // Keep the highlighted option in view
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const runCommand = (command: Command | undefined) => {
    if (!command) return;
    const result = command.run();
    if (result !== 'keep-open') close();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(filtered[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      // The input is the only focus stop; arrows move through the options
      e.preventDefault();
    }
  };

  let lastGroup = '';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
            onKeyDown={onKeyDown}
            className="glass relative w-full max-w-xl overflow-hidden rounded-2xl shadow-2xl shadow-black/40"
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -4 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or search…"
                className="h-12 flex-1 bg-transparent text-sm text-fg placeholder:text-muted outline-none"
                role="combobox"
                aria-expanded="true"
                aria-controls="command-list"
                aria-activedescendant={filtered[active] ? `cmd-${filtered[active].id}` : undefined}
                aria-autocomplete="list"
              />
              <span className="kbd">esc</span>
            </div>

            <div ref={listRef} id="command-list" role="listbox" aria-label="Commands" className="max-h-[min(60vh,420px)] overflow-y-auto p-2">
              {filtered.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted">No results for “{query}”</p>}
              {filtered.map((c, i) => {
                const header = c.group !== lastGroup ? c.group : null;
                lastGroup = c.group;
                const selected = i === active;
                return (
                  <div key={c.id}>
                    {header && <p className="px-3 pb-1.5 pt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">{header}</p>}
                    <div
                      id={`cmd-${c.id}`}
                      role="option"
                      aria-selected={selected}
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={() => runCommand(c)}
                      className={`relative flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                        selected ? 'text-fg' : 'text-muted'
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="command-active"
                          className="absolute inset-0 rounded-lg bg-surface-2 ring-1 ring-line"
                          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                        />
                      )}
                      <span className={`relative [&>svg]:h-4 [&>svg]:w-4 ${selected ? 'text-primary-500' : ''}`} aria-hidden>
                        {c.icon}
                      </span>
                      <span className="relative flex-1 truncate">{c.label}</span>
                      {c.hint && <span className="relative hidden font-mono text-[11px] text-muted sm:inline">{c.hint}</span>}
                      {selected && <ArrowRight className="relative h-3.5 w-3.5 text-muted" aria-hidden />}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-line px-4 py-2.5 font-mono text-[11px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="kbd">↑</span>
                <span className="kbd">↓</span> to move
                <span className="kbd ml-2">↵</span> to select
              </span>
              <span>omar@portfolio</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
