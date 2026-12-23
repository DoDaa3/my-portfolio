'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useReducedMotion } from 'motion/react';
import { OPEN_CHAT_EVENT } from '@/lib/events';
import { randomChar } from '@/lib/glyphs';
import { track } from '@/lib/clarity';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  error?: boolean;
}

const PROJECT_SUGGESTIONS = [
  'What was the hardest part of this project?',
  'What was Omar’s role here?',
  'Which technologies did he use?',
  'What would he improve next?',
];

const SUGGESTIONS = [
  'What’s Omar’s experience with React?',
  'Tell me about FlowBoard',
  'Is he open to remote work?',
  'What did he build at Metaverse?',
];

const CONTACT_EMAIL = 'amineomar019@gmail.com';
const MAX_LENGTH = 1000;

const SITE_ORIGIN = 'https://omaramine.vercel.app';

function ChatLink({ href, children }: { href: string; children: ReactNode }) {
  const url = href.replace(/[.,;:]$/, '');
  // Links to this site stay in the tab (the chat stays open across pages)
  const internal = url.startsWith(SITE_ORIGIN) || url.startsWith('/');
  return (
    <a
      href={internal ? url.replace(SITE_ORIGIN, '') || '/' : url}
      {...(internal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
      className="font-medium text-primary-600 dark:text-primary-400 underline underline-offset-2 break-words"
    >
      {children}
    </a>
  );
}

// Minimal formatting for assistant replies: **bold**, [markdown](links), bare URLs and emails
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\((?:https?:\/\/|\/)[^\s)]+\)|https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;
  return text.split(pattern).map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    const md = part.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);
    if (md) {
      return <ChatLink key={key} href={md[2]}>{md[1]}</ChatLink>;
    }
    if (/^https?:\/\//.test(part)) {
      // Keep sentence punctuation outside the link
      const trailing = part.match(/[.,;:]$/)?.[0] ?? '';
      const url = trailing ? part.slice(0, -1) : part;
      return (
        <span key={key}>
          <ChatLink href={url}>{url.startsWith(SITE_ORIGIN) ? url.replace('https://', '') : url}</ChatLink>
          {trailing}
        </span>
      );
    }
    if (/^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(part)) {
      return (
        <a key={key} href={`mailto:${part}`} className="font-medium text-primary-600 dark:text-primary-400 underline underline-offset-2">
          {part}
        </a>
      );
    }
    return part;
  });
}

function FormattedText({ text, tail }: { text: string; tail?: ReactNode }) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, b) => {
        const lines = block.split('\n');
        if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
          return (
            <ul key={b} className="list-disc pl-5 space-y-1 marker:text-signal-ink [&:not(:first-child)]:mt-2">
              {lines.map((l, i) => (
                <li key={i}>
                  {renderInline(l.replace(/^\s*[-*•]\s+/, ''), `${b}-${i}`)}
                  {b === blocks.length - 1 && i === lines.length - 1 && tail}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={b} className="[&:not(:first-child)]:mt-2">
            {lines.map((l, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {renderInline(l.replace(/^\s*[-*•]\s+/, '• '), `${b}-${i}`)}
              </span>
            ))}
            {b === blocks.length - 1 && tail}
          </p>
        );
      })}
    </>
  );
}

const Prompt = ({ className = 'text-signal-ink' }: { className?: string }) => (
  <span className={`shrink-0 font-mono ${className}`} aria-hidden>
    ❯
  </span>
);

const Caret = () => <span className="caret ml-0.5 inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-signal" aria-hidden />;

/** Characters that keep changing until the answer replaces them, like the code in the hero */
function Unsettled({ length }: { length: number }) {
  const reduced = useReducedMotion();
  const [glyphs, setGlyphs] = useState('');
  useEffect(() => {
    if (reduced) return;
    const shuffle = () => setGlyphs(Array.from({ length }, randomChar).join(''));
    shuffle();
    const timer = setInterval(shuffle, 70);
    return () => clearInterval(timer);
  }, [length, reduced]);
  return (
    <span aria-hidden>
      <span className="font-mono text-primary-600 dark:text-primary-400">{glyphs}</span>
      <Caret />
    </span>
  );
}

export default function ChatWidget() {
  const pathname = usePathname();
  const [suggestions, setSuggestions] = useState(SUGGESTIONS);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    launcherRef.current?.focus();
  }, []);

  // After hydration: the prebuilt 404 page doesn't know which address it is shown for
  useEffect(() => setSuggestions(pathname.startsWith('/projects/') ? PROJECT_SUGGESTIONS : SUGGESTIONS), [pathname]);

  // The hero card and the command menu open the chat through a window event
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (open) track('chat_opened');
  }, [open]);

  // Focus the input when opening; Esc closes
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 150);
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  // Keep the latest message in view while it streams
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // Grow the textarea with its content, up to ~4 lines
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [input]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const send = async (text: string) => {
    const question = text.trim().slice(0, MAX_LENGTH);
    if (!question || streaming) return;
    track('chat_question');

    const history = [...messages.filter((m) => !m.error), { role: 'user' as const, content: question }];
    setMessages([...messages, { role: 'user', content: question }, { role: 'assistant', content: '' }]);
    setInput('');
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const updateLast = (update: (m: Message) => Message) =>
      setMessages((prev) => [...prev.slice(0, -1), update(prev[prev.length - 1])]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })), page: pathname }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || 'Something went wrong.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        updateLast((m) => ({ ...m, content: m.content + chunk }));
      }
      updateLast((m) => (m.content.trim() ? m : { ...m, error: true, content: 'I couldn’t come up with an answer. Try rephrasing your question.' }));
    } catch (err) {
      if (controller.signal.aborted) return;
      const reason = err instanceof Error ? err.message : 'Something went wrong.';
      updateLast(() => ({
        role: 'assistant',
        error: true,
        content: `${reason} You can always reach Omar directly at ${CONTACT_EMAIL}.`,
      }));
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStreaming(false);
    }
  };

  const reset = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setMessages([]);
    setInput('');
    inputRef.current?.focus();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  };

  return (
    <>
      {/* Launcher */}
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ask my AI about Omar"
        aria-expanded={open}
        aria-controls="ask-ai-panel"
        className={`fixed z-40 bottom-5 right-5 sm:bottom-6 sm:right-6 group glass flex items-center gap-2 h-12 pl-4 pr-5 rounded-full text-fg font-medium shadow-xl shadow-black/10 dark:shadow-black/40 hover:border-signal/60 hover:-translate-y-0.5 transition-all duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-400/50 ${
          open ? 'opacity-0 scale-90 pointer-events-none' : 'opacity-100 scale-100'
        }`}
      >
        <Prompt className="text-signal-ink transition-transform duration-300 group-hover:translate-x-0.5" />
        <span className="font-mono text-sm">Ask my AI</span>
      </button>

      {/* Panel */}
      <div
        id="ask-ai-panel"
        role="dialog"
        aria-modal="false"
        aria-label="Ask my AI about Omar"
        className={`fixed z-[70] inset-0 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[400px] sm:h-[600px] sm:max-h-[calc(100vh-3rem)] flex flex-col overflow-hidden bg-surface/95 backdrop-blur-md sm:rounded-2xl sm:border border-line shadow-2xl shadow-black/30 origin-bottom-right transition-all duration-300 ease-out ${
          open ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-4 pointer-events-none invisible'
        }`}
      >
        {/* Header */}
        <div className="relative flex items-center gap-3 px-4 py-3.5 border-b border-line bg-surface-2/60 text-fg">
          <Image src="/images/profile.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-lg object-cover object-[center_20%]" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold leading-tight">Ask about Omar</p>
            <p className="font-mono text-[11px] text-muted truncate">Answers from my portfolio</p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={reset}
              className="p-2 rounded-lg hover:bg-surface-2 text-muted hover:text-fg transition-colors"
              aria-label="Start a new conversation"
              title="New conversation"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={close}
            className="p-2 rounded-lg hover:bg-surface-2 text-muted hover:text-fg transition-colors"
            aria-label="Close chat"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Messages */}
        <div ref={listRef} data-clarity-mask="true" className="flex-1 overflow-y-auto px-4 py-5 text-sm leading-relaxed text-fg" aria-live="polite">
          <p>I’m Omar’s AI assistant. Ask me anything about his experience, projects or skills.</p>

          {messages.length === 0 && (
            <ul className="mt-5 border-t border-line">
              {suggestions.map((s) => (
                <li key={s} className="border-b border-line">
                  <button
                    type="button"
                    onClick={() => send(s)}
                    className="group -mx-4 flex w-[calc(100%+2rem)] gap-2.5 px-4 py-3 text-left font-mono text-[13px] transition-colors hover:bg-surface-2/70 focus-visible:bg-surface-2/70"
                  >
                    <Prompt className="text-muted transition-colors group-hover:text-signal-ink group-focus-visible:text-signal-ink" />
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {messages.map((m, i) => {
            if (m.role === 'user') {
              return (
                <div key={i} className="-mx-4 mt-6 flex gap-2.5 bg-surface-2/70 px-4 py-2.5 font-mono text-[13px]">
                  <Prompt />
                  <p className="min-w-0 whitespace-pre-wrap break-words">
                    <span className="sr-only">You: </span>
                    {m.content}
                  </p>
                </div>
              );
            }
            const arriving = streaming && i === messages.length - 1;
            return (
              <div key={i} className={`mt-4 break-words ${m.error ? 'text-red-700 dark:text-red-300' : ''}`}>
                {m.content === '' && arriving ? (
                  <span role="status">
                    <span className="sr-only">Writing an answer</span>
                    <Unsettled length={22} />
                  </span>
                ) : (
                  <FormattedText text={m.content} tail={arriving ? <Unsettled length={5} /> : undefined} />
                )}
              </div>
            );
          })}
        </div>

        {/* Input */}
        <form onSubmit={onSubmit} className="border-t border-line bg-surface/80 px-3 pt-3 pb-2">
          <div className="flex items-start gap-2 rounded-xl border border-line-strong bg-canvas/60 focus-within:border-signal focus-within:ring-4 focus-within:ring-signal/15 transition-all pl-3.5 pr-1.5 py-1.5">
            <Prompt className="py-2 leading-6 text-signal-ink sm:leading-5" />
            <label htmlFor="ask-ai-input" className="sr-only">Your question</label>
            <textarea
              id="ask-ai-input"
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={MAX_LENGTH}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Type your question…"
              className="flex-1 resize-none bg-transparent py-2 font-mono text-base sm:text-[13px] sm:leading-5 text-fg placeholder:text-muted caret-signal outline-none max-h-28"
            />
            <button
              type="submit"
              disabled={!input.trim() || streaming}
              aria-label="Send"
              className="w-9 h-9 shrink-0 self-end rounded-lg flex items-center justify-center bg-signal text-midnight hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100 transition-[color,background-color,filter]"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
          <p className="mt-2 text-[11px] text-center text-muted">
            AI can make mistakes. For anything important, email{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-2 hover:text-fg">Omar</a>.
          </p>
        </form>
      </div>
    </>
  );
}
