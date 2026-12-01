'use client';

export default function StoreError({ reset }) {
  return (
    <div className="container-x py-28 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-3xl font-semibold">We hit a snag</h1>
      <p className="mx-auto mt-3 max-w-md text-ink/60">The page could not be loaded. This is usually temporary, so please try again.</p>
      <button onClick={reset} className="btn-gold mt-8">Try again</button>
    </div>
  );
}
