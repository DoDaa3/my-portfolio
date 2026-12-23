'use client';

import { useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import CodeField from '@/components/ui/CodeField';
import SectionHeading from '@/components/ui/SectionHeading';
import { track } from '@/lib/clarity';
import { startWave } from '@/lib/events';
import { profile } from '@/lib/profile';

type Values = { name: string; email: string; message: string };
type Field = keyof Values;

const EMPTY: Values = { name: '', email: '', message: '' };
const FIELDS: Field[] = ['name', 'email', 'message'];

/** Validation written the way a type checker would say it, plus what to do about it */
function typeCheck({ name, email, message }: Values): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  if (!name.trim()) errors.name = "Property 'name' is missing. What should I call you?";
  if (!email.trim()) errors.email = "Property 'email' is missing. I need it to write back.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) errors.email = `"${email}" is not assignable to type Email. It needs an @ and a domain.`;
  if (!message.trim()) errors.message = "Property 'message' is missing. A line or two is enough.";
  return errors;
}

/** The contact form is a function call: visitors type the arguments and run it */
function Contact() {
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<{ type: 'idle' | 'sending' | 'success' | 'error'; message: string }>({ type: 'idle', message: '' });
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const runRef = useRef<HTMLButtonElement>(null);

  const errors = typeCheck(values);
  const visible = (field: Field) => (touched[field] ? errors[field] : undefined);

  const copyEmail = () => {
    navigator.clipboard?.writeText(profile.email).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  const onChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (status.type === 'success') setStatus({ type: 'idle', message: '' });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status.type === 'sending') return;
    const firstWrong = FIELDS.find((f) => errors[f]);
    if (firstWrong) {
      setTouched({ name: true, email: true, message: true });
      formRef.current?.querySelector<HTMLElement>(`[name="${firstWrong}"]`)?.focus();
      return;
    }
    setStatus({ type: 'sending', message: '' });

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setStatus({ type: 'error', message: data?.error || `Server error (${res.status}). Please try again later.` });
        return;
      }
      track('contact_sent');
      setStatus({ type: 'success', message: "Message sent. I'll get back to you soon." });
      setValues(EMPTY);
      setTouched({});
      const button = runRef.current?.getBoundingClientRect();
      if (button) startWave(button.left + button.width / 2, button.top + button.height / 2);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'request failed';
      setStatus({ type: 'error', message: `Network error: ${reason}. Please try again later.` });
    }
  };

  const problems = FIELDS.filter((f) => visible(f)).length;
  const input =
    'min-w-0 flex-1 border-0 border-b-2 border-dotted border-white/40 bg-transparent p-0 pb-0.5 text-signal-ink caret-white outline-none transition-colors placeholder:text-white/55 hover:border-white/70 focus:border-solid focus:border-signal';

  const field = (name: Field) => ({
    id: `contact-${name}`,
    name,
    value: values[name],
    onChange,
    onBlur: () => values[name] && setTouched((prev) => ({ ...prev, [name]: true })),
    'aria-invalid': !!visible(name),
    'aria-describedby': visible(name) ? `contact-${name}-error` : undefined,
    required: true,
  });

  return (
    <section id="contact" className="blue-screen relative overflow-hidden bg-canvas px-4 py-24 text-fg sm:px-6 sm:py-32 lg:px-8">
      {/* Quieter behind the text on the left, full strength around the form */}
      <CodeField className="lg:[mask-image:linear-gradient(to_right,rgb(0_0_0/0.45)_35%,black_55%)]" />

      <div className="container-max relative grid gap-14 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <div>
          <SectionHeading title="Get in touch" command="open --new-project" />
          <p className="-mt-4 max-w-[46ch] text-lg leading-relaxed text-muted">
            I&apos;m always open to discussing new projects, creative ideas, or opportunities to be part of your vision. Feel free to
            reach out!
          </p>
          <button type="button" onClick={copyEmail} className="mt-8 inline-flex max-w-full items-center gap-3 text-lg font-medium text-fg underline decoration-white/40 decoration-2 underline-offset-[6px] hover:decoration-white">
            <span className="truncate">{profile.email}</span>
            {copied ? <Check className="h-4 w-4 shrink-0" aria-hidden /> : <Copy className="h-4 w-4 shrink-0" aria-hidden />}
            <span className="sr-only" aria-live="polite">
              {copied ? 'Copied to clipboard' : 'Copy email address'}
            </span>
          </button>
          <p className="mt-4 text-muted">Casablanca, Morocco. Open to opportunities, including remote.</p>
        </div>

        <form data-clarity-mask="true" ref={formRef} onSubmit={onSubmit} onKeyDown={onKeyDown} noValidate className="rounded-xl bg-surface p-5 font-mono text-[15px] shadow-2xl shadow-midnight/40 ring-1 ring-line sm:p-9 sm:text-lg">
          <p aria-hidden>
            <span className="text-syntax">await</span> omar.contact({'{'}
          </p>

          <div className="space-y-5 py-5 pl-4 sm:pl-8">
            <Argument name="name" error={visible('name')}>
              <Quote />
              <input {...field('name')} type="text" autoComplete="name" placeholder="Your name" className={`${input} ${visible('name') ? 'squiggle' : ''}`} />
              <Quote />
            </Argument>
            <Argument name="email" error={visible('email')}>
              <Quote />
              <input {...field('email')} type="email" autoComplete="email" placeholder="you@company.com" className={`${input} ${visible('email') ? 'squiggle' : ''}`} />
              <Quote />
            </Argument>
            <Argument name="message" error={visible('message')} multiline>
              <textarea
                {...field('message')}
                rows={4}
                placeholder="Tell me about your project or role"
                className={`${input} block w-full resize-none leading-relaxed [field-sizing:content] min-h-[7.5rem]`}
              />
            </Argument>
          </div>

          <p aria-hidden>{'});'}</p>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button ref={runRef} type="submit" disabled={status.type === 'sending'} className="btn-primary px-6 py-3 font-sans text-base disabled:cursor-wait disabled:opacity-70">
              <Play className="h-4 w-4 fill-current" aria-hidden />
              {status.type === 'sending' ? 'Sending...' : 'Send message'}
            </button>
            <p
              role={status.type === 'error' ? 'alert' : 'status'}
              className={`min-w-0 flex-1 basis-56 text-sm leading-relaxed ${status.type === 'error' ? 'text-[#ffc9c0]' : 'text-muted'}`}
            >
              {status.message ||
                (problems > 0 ? (
                  `Found ${problems} ${problems === 1 ? 'error' : 'errors'}. Fix ${problems === 1 ? 'it' : 'them'} and run again.`
                ) : (
                  <span className="hidden sm:inline">or press ⌘ Enter</span>
                ))}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}

const Quote = ({ children = '"' }: { children?: ReactNode }) => (
  <span aria-hidden className="text-signal-ink">
    {children}
  </span>
);

function Argument({ name, error, multiline, children }: { name: Field; error?: string; multiline?: boolean; children: ReactNode }) {
  return (
    <div>
      <div className={multiline ? '' : 'flex items-baseline'}>
        <label htmlFor={`contact-${name}`} className="shrink-0 text-fg">
          {name}
          <span aria-hidden>: {multiline && <Quote>`</Quote>}</span>
        </label>
        {!multiline && <span className="w-[1ch]" />}
        {multiline ? <div className="mt-2">{children}</div> : children}
        <span aria-hidden>
          {multiline && <Quote>`</Quote>},
        </span>
      </div>
      {error && (
        <p id={`contact-${name}-error`} className="mt-2 text-sm leading-snug text-[#ffc9c0]">
          {error}
        </p>
      )}
    </div>
  );
}

export default Contact;
