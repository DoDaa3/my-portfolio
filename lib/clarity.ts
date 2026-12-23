import { SITE_URL } from './site';

/**
 * Microsoft Clarity: heatmaps and recordings of how visitors use the site.
 * It is only loaded after a visitor says yes, and only on the live site.
 * The project ID is public (it is part of the script address), so it isn't a secret.
 */
const PROJECT_ID = '';

/** The question also shows in development, so it can be looked at before the ID exists */
export const clarityEnabled = PROJECT_ID !== '' || process.env.NODE_ENV === 'development';

const CONSENT_KEY = 'analytics-consent';
export type Consent = 'granted' | 'denied';

type ClarityCall = ((...args: unknown[]) => void) & { q?: unknown[][] };
declare global {
  interface Window {
    clarity?: ClarityCall;
  }
}

export function readConsent(): Consent | null {
  try {
    const saved = localStorage.getItem(CONSENT_KEY);
    return saved === 'granted' || saved === 'denied' ? saved : null;
  } catch {
    return null;
  }
}

export function loadClarity() {
  if (!PROJECT_ID || window.clarity || window.location.origin !== SITE_URL) return;
  // Calls made before the script arrives wait in a queue that Clarity reads
  const queue: ClarityCall = (...args) => void (queue.q ??= []).push(args);
  window.clarity = queue;
  // Never shared with Microsoft's ads
  window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${PROJECT_ID}`;
  document.head.appendChild(script);
}

export function saveConsent(consent: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, consent);
  } catch {
    // Private mode: the answer counts for this page only
  }
  if (consent === 'granted') return loadClarity();
  if (window.clarity) {
    // Clears Clarity's cookies. The reload then leaves the script out completely
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
    setTimeout(() => window.location.reload(), 400);
  }
}

/** Marks a moment in the recording. Does nothing when the visitor said no */
export const track = (event: 'chat_opened' | 'chat_question' | 'cv_opened' | 'contact_sent') => window.clarity?.('event', event);
