'use client';

import { useEffect, useState } from 'react';
import { clarityEnabled, loadClarity, readConsent, saveConsent, track, type Consent } from '@/lib/clarity';

const OPEN_EVENT = 'portfolio:analytics-choice';

/**
 * Asks once whether Microsoft Clarity may record the visit. Nothing loads before a yes.
 * It waits until the visitor scrolls past the first screen, so it never covers the hero or the CV button.
 */
export default function AnalyticsConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!clarityEnabled) return;
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);

    const consent = readConsent();
    if (consent === 'granted') loadClarity();
    const onScroll = () => {
      if (window.scrollY < window.innerHeight * 0.8) return;
      window.removeEventListener('scroll', onScroll);
      show();
    };
    if (!consent) window.addEventListener('scroll', onScroll, { passive: true });

    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('a[href$="Omar-Amine-CV.pdf"]')) track('cv_opened');
    };
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener(OPEN_EVENT, show);
      document.removeEventListener('click', onClick);
    };
  }, []);

  if (!open) return null;

  const answer = (consent: Consent) => {
    saveConsent(consent);
    setOpen(false);
  };

  return (
    <section
      aria-label="Analytics choice"
      className="fade-up fixed bottom-20 left-4 right-4 z-40 rounded-2xl border border-line-strong bg-surface p-4 text-sm shadow-xl shadow-black/15 dark:shadow-black/40 sm:bottom-6 sm:left-6 sm:right-auto sm:w-[23rem] sm:p-5"
    >
      <h2 className="font-mono text-[13px] text-fg">
        <span className="text-signal-ink" aria-hidden>
          ❯{' '}
        </span>
        Can I see how you use this site?
      </h2>
      <p className="mt-2 leading-relaxed text-muted">
        If you say yes, Microsoft Clarity records clicks and scrolling, using cookies. What you type stays hidden.{' '}
        <a href="https://privacy.microsoft.com/privacystatement" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-fg">
          Privacy details
        </a>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => answer('denied')} className="btn-ghost !px-3">
          No thanks
        </button>
        <button type="button" onClick={() => answer('granted')} className="btn-ghost !px-3">
          Yes, that’s fine
        </button>
      </div>
    </section>
  );
}

/** In the footer, so an answer can be changed at any time */
export function AnalyticsChoiceButton() {
  if (!clarityEnabled) return null;
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className="mt-1 text-sm text-muted underline underline-offset-2 transition-colors hover:text-fg"
    >
      Cookie choice
    </button>
  );
}
