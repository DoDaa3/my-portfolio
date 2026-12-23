'use client';

import { useEffect, useState } from 'react';

/** How long the visitor has been here, the way a shell reports a finished session */
export default function SessionTime() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const read = () => setSeconds(Math.floor(performance.now() / 1000));
    read();
    const timer = window.setInterval(read, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const minutes = Math.floor(seconds / 60);
  return (
    <p className="mt-3 font-mono text-sm text-muted" aria-hidden>
      <span className="text-signal-ink">❯</span> exit 0 <span className="tabular-nums">(session: {minutes > 0 && `${minutes}m `}{seconds % 60}s)</span>
    </p>
  );
}
