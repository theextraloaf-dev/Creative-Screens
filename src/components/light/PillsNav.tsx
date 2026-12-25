/** A titled row of pill links: a service's other ranges, a section's brands. Nothing to link to, nothing shown. */
export function PillsNav({ title, links }: { title: string; links: { href: string; label: string; current?: boolean }[] }) {
  if (links.length === 0) return null;
  return (
    <nav className="lranges-nav" aria-label={title}>
      <h2 className="lranges-nav__title">{title}</h2>
      <div className="lpills">
        {links.map((l) => (
          <a key={l.href} href={l.href} className={`lpill${l.current ? ' is-active' : ''}`} aria-current={l.current ? 'page' : undefined}>{l.label}</a>
        ))}
      </div>
    </nav>
  );
}
