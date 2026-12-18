import type { ElementType } from 'react';

interface Props {
  text: string;
  as?: ElementType;
  className?: string;
  /** Delay before the first word, in ms */
  delay?: number;
  /** Delay between words, in ms */
  stagger?: number;
}

/**
 * Each word slides up out of its own mask. Pure CSS (see .mask-word in globals.css),
 * so it plays before hydration and turns off with prefers-reduced-motion.
 */
export default function MaskedReveal({ text, as: Tag = 'span', className, delay = 0, stagger = 70 }: Props) {
  const words = text.split(' ');
  return (
    <Tag className={className}>
      {words.map((word, i) => (
        <span key={i}>
          <span className="mask-word">
            <span style={{ ['--d' as string]: `${delay + i * stagger}ms` }}>{word}</span>
          </span>
          {/* A real space between words, so text wraps and reads normally */}
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </Tag>
  );
}
