import type { ElementType } from 'react';

interface Props {
  text: string;
  as?: ElementType;
  className?: string;
  /** Delay before the first word, in ms */
  delay?: number;
  /** Delay between words, in ms */
  stagger?: number;
  /** Mark every letter so a click wave can lift it (see Hero) */
  ripple?: boolean;
}

/**
 * Each word slides up out of its own mask. Pure CSS (see .mask-word in globals.css),
 * so it plays before hydration and turns off with prefers-reduced-motion.
 */
export default function MaskedReveal({ text, as: Tag = 'span', className, delay = 0, stagger = 70, ripple = false }: Props) {
  const words = text.split(' ');
  return (
    // Split letters would be spelled out by screen readers, so the full text is the name
    <Tag className={className} aria-label={ripple ? text : undefined}>
      {words.map((word, i) => (
        <span key={i} aria-hidden={ripple || undefined}>
          <span className="mask-word">
            <span style={{ ['--d' as string]: `${delay + i * stagger}ms` }}>
              {ripple
                ? [...word].map((letter, l) => (
                    <span key={l} data-ripple="letter" className="inline-block">
                      {letter}
                    </span>
                  ))
                : word}
            </span>
          </span>
          {/* A real space between words, so text wraps and reads normally */}
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </Tag>
  );
}
