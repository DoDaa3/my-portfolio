'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, Clock, Copy, Mail, MapPin, Send } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import SpotlightCard from '@/components/ui/SpotlightCard';
import Reveal from '@/components/ui/Reveal';
import Magnetic from '@/components/ui/Magnetic';
import { profile } from '@/lib/profile';

function Contact() {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyEmail = () => {
    navigator.clipboard?.writeText(profile.email).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus({ type: '', message: '' });

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const text = await res.text();
        let errorMsg = 'Something went wrong.';
        try {
          const data = JSON.parse(text);
          errorMsg = data.error || errorMsg;
        } catch {
          errorMsg = `Server error (${res.status}). Please try again later.`;
        }
        setStatus({ type: 'error', message: errorMsg });
      } else {
        const data = await res.json();
        setStatus({ type: 'success', message: data.message || 'Message sent successfully! I\'ll get back to you soon.' });
        setFormData({ name: '', email: '', message: '' });
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'request failed';
      setStatus({ type: 'error', message: `Network error: ${reason}. Please try again later.` });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="section-padding">
      <div className="container-max">
        <SectionHeading
          index="06"
          label="contact"
          title={
            <>
              Get In <span className="text-muted">Touch</span>
            </>
          }
        />

        <div className="grid gap-4 lg:grid-cols-[1fr_1.25fr]">
          {/* Contact info */}
          <Reveal>
            <SpotlightCard className="h-full" innerClassName="flex h-full flex-col p-6 sm:p-8">
              <h3 className="text-2xl font-semibold tracking-tight text-fg">Let&apos;s work together</h3>
              <p className="mt-3 leading-relaxed text-muted">
                I&apos;m always open to discussing new projects, creative ideas, or opportunities to be part of your vision. Feel
                free to reach out!
              </p>

              <dl className="mt-8 space-y-3">
                <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-2/60 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line bg-surface text-primary-500">
                    <Mail className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-gray-500">Email</dt>
                    <dd className="truncate font-medium text-fg">
                      <a href={`mailto:${profile.email}`} className="hover:text-primary-500 transition-colors">
                        {profile.email}
                      </a>
                    </dd>
                  </div>
                  <button
                    type="button"
                    onClick={copyEmail}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line text-muted transition-colors hover:bg-surface hover:text-fg"
                    aria-label={copied ? 'Email copied' : 'Copy email address'}
                    title={copied ? 'Copied' : 'Copy'}
                  >
                    {copied ? <Check className="h-4 w-4 text-primary-500" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  </button>
                </div>
                {[
                  { icon: MapPin, label: 'Location', value: 'Casablanca, Morocco' },
                  { icon: Clock, label: 'Availability', value: 'Open to opportunities' },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-4 rounded-xl border border-line bg-surface-2/60 p-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line bg-surface text-primary-500">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-gray-500">{label}</dt>
                      <dd className="font-medium text-fg">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
              <p aria-live="polite" className="sr-only">
                {copied ? 'Email address copied to clipboard' : ''}
              </p>
            </SpotlightCard>
          </Reveal>

          {/* Contact form */}
          <Reveal delay={0.06}>
            <SpotlightCard className="h-full" innerClassName="p-6 sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-5">
                <p className="font-mono text-[11px] text-gray-500">
                  <span className="text-primary-500">POST</span> /api/contact
                </p>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="mb-2 block text-sm font-medium text-fg">
                      Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      autoComplete="name"
                      className="field"
                      placeholder="Your name"
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-medium text-fg">
                      Email
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      autoComplete="email"
                      className="field"
                      placeholder="your@email.com"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="message" className="mb-2 block text-sm font-medium text-fg">
                    Message
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    rows={6}
                    className="field resize-none"
                    placeholder="Your message..."
                  />
                </div>

                {status.message && (
                  <div
                    role={status.type === 'error' ? 'alert' : 'status'}
                    className={`rounded-lg border p-4 text-sm ${
                      status.type === 'success'
                        ? 'border-primary-500/30 bg-primary-500/10 text-primary-700 dark:text-primary-300'
                        : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {status.message}
                  </div>
                )}

                <Magnetic strength={0.12} className="w-full">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? 'Sending...' : 'Send Message'}
                    {!submitting && <Send className="h-4 w-4" aria-hidden />}
                  </button>
                </Magnetic>
              </form>
            </SpotlightCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default Contact;
