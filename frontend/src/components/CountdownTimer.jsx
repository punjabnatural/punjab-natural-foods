'use client';

import { useEffect, useState } from 'react';

export default function CountdownTimer({ endsAt }) {
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000)));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds(Math.max(0, Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  if (!seconds) return null;
  const units = [
    { label: 'Days', value: Math.floor(seconds / 86400) },
    { label: 'Hours', value: Math.floor((seconds % 86400) / 3600) },
    { label: 'Minutes', value: Math.floor((seconds % 3600) / 60) },
    { label: 'Seconds', value: seconds % 60 },
  ];

  return (
    <div className="mt-7" aria-label="Sale ends in">
      <p className="label">Limited-time offer</p>
      <div className="mt-2 flex gap-2">
        {units.map((unit) => <div key={unit.label} className="min-w-[58px] rounded-xl border border-ink/10 bg-white px-2 py-2 text-center">
          <span className="block font-serif text-xl font-semibold">{String(unit.value).padStart(2, '0')}</span>
          <span className="text-[9px] uppercase tracking-wider text-ink/50">{unit.label}</span>
        </div>)}
      </div>
    </div>
  );
}
