import { highlight, type Tone } from '@/lib/highlight';

const COLORS: Record<Tone, string> = {
  keyword: 'text-primary-600 dark:text-primary-400',
  string: 'text-signal-ink',
  number: 'text-signal-ink',
  comment: 'text-muted',
  mark: 'text-muted',
  plain: 'text-fg',
};

/** One syntax-colored line of code */
export default function Code({ line }: { line: string }) {
  return highlight(line).map((piece, i) => (
    <span key={i} className={COLORS[piece.tone]}>
      {piece.text}
    </span>
  ));
}
