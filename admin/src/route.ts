/* The address bar: #/overview, #/services, #/services/signage, #/services/signage/2 (its third range), #/services/new, #/history.
   A form with unsaved changes can hold the page while it asks what to do. */
import { useCallback, useEffect, useState } from 'react';

export interface Route { screen: string; id?: string; sub?: string }

export function parse(hash: string): Route {
  const [screen = '', id, sub] = hash.replace(/^#\/?/, '').split('/').map((p) => { try { return decodeURIComponent(p); } catch { return ''; } });
  return { screen: screen || 'overview', ...(id && { id }), ...(sub && { sub }) };
}

const sameForm = (a: Route, b: Route) => a.screen === b.screen && a.id === b.id;

export function useRoute(dirty: boolean) {
  const [hash, setHash] = useState(window.location.hash);
  const [asked, setAsked] = useState<string | null>(null);

  useEffect(() => {
    const onChange = () => {
      const next = window.location.hash;
      if (next === hash) { setAsked(null); return; }
      if (dirty && !sameForm(parse(hash), parse(next))) setAsked(next);
      else { setHash(next); window.scrollTo(0, 0); }
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, [hash, dirty]);

  useEffect(() => {
    if (!dirty) return undefined;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [dirty]);

  const stay = useCallback(() => { window.history.replaceState(null, '', hash || '#/overview'); setAsked(null); }, [hash]);
  const leave = useCallback(() => { if (asked !== null) { setHash(asked); setAsked(null); window.scrollTo(0, 0); } }, [asked]);
  return { route: parse(hash), asked: asked !== null, stay, leave };
}
