import type { ReactNode } from 'react';
import Reveal from './Reveal';

interface Props {
  index: string;
  label: string;
  title: ReactNode;
  description?: ReactNode;
}

/** Editorial section header: a mono index/label line above a large title. */
export default function SectionHeading({ index, label, title, description }: Props) {
  return (
    <Reveal className="mb-12 sm:mb-16 max-w-2xl">
      <p className="eyebrow mb-4">
        <span className="text-muted">{index} /</span> {label}
      </p>
      <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-fg">{title}</h2>
      {description && <p className="mt-4 text-muted leading-relaxed">{description}</p>}
    </Reveal>
  );
}
