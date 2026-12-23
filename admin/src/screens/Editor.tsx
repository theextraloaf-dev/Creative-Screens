/* One item's form: holds what has been typed until it is saved, says what is still missing, saves and deletes. */
import { ChevronRight, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { publishIssues } from '../../../content/checks.ts';
import { itemName, same } from '../../../content/diff.ts';
import { isListKind, type Client, type Content, type Home, type Kind, type ListItem, type Question, type Service, type Settings, type Work } from '../../../content/schema.ts';
import { api } from '../api.ts';
import type { Shared } from '../App.tsx';
import { KIND_TITLES, linkTo, LISTS, pageOf } from '../kinds.ts';
import { Dialog } from '../ui/Dialog.tsx';
import { UploadCount } from '../ui/Photo.tsx';
import { ClientForm, HomeForm, QuestionForm, SettingsForm } from './forms.tsx';
import { RangeForm } from './RangeForm.tsx';
import { SidePanel } from './SidePanel.tsx';
import { ServiceForm } from './ServiceForm.tsx';
import { WorkForm } from './WorkForm.tsx';

type Item = ListItem | Home | Settings;

function find(content: Content, kind: Kind, id: string): Item | undefined {
  if (!isListKind(kind)) return content[kind];
  return id === 'new' ? LISTS[kind].blank(content) : (content[kind] as ListItem[]).find((x) => x.slug === id);
}

function withItem(content: Content, kind: Kind, id: string, item: Item): Content {
  if (!isListKind(kind)) return { ...content, [kind]: item };
  const list = content[kind] as ListItem[];
  return { ...content, [kind]: id === 'new' ? [...list, item] : list.map((x) => (x.slug === id ? item : x)) };
}

function Form({ kind, item, content, sub, id, set }: { kind: Kind; item: Item; content: Content; sub?: string; id: string; set: (x: Item) => void }) {
  if (kind === 'services') {
    const service = item as Service, at = Number(sub);
    return sub !== undefined && service.ranges[at] ? <RangeForm key={at} service={service} at={at} onChange={set} /> : <ServiceForm service={service} id={id} onChange={set} />;
  }
  if (kind === 'work') return <WorkForm job={item as Work} services={content.services} onChange={set} />;
  if (kind === 'clients') return <ClientForm client={item as Client} onChange={set} />;
  if (kind === 'faq') return <QuestionForm question={item as Question} onChange={set} />;
  return kind === 'home' ? <HomeForm home={item as Home} onChange={set} /> : <SettingsForm settings={item as Settings} onChange={set} />;
}

export function Editor({ kind, id, sub, state, reload, say, onDirty }: Shared & { kind: Kind; id: string; sub?: string; onDirty: (d: boolean) => void }) {
  const [start, setStart] = useState(() => find(state.content, kind, id));
  const [item, setItem] = useState(start);
  const [rev, setRev] = useState(state.meta[`${kind}/${id}`]?.rev ?? 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [uploads, setUploads] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const countUpload = useCallback((by: 1 | -1) => setUploads((n) => n + by), []);
  const isNew = id === 'new';
  const dirty = !!item && !same(item, start);

  useEffect(() => { onDirty(dirty || uploads > 0); return () => onDirty(false); }, [dirty, uploads, onDirty]);

  const issues = useMemo(() => {
    if (!item) return [];
    const own = isListKind(kind) ? (item as ListItem).slug : 'main';
    return publishIssues(withItem(state.content, kind, id, item)).filter((x) => x.kind === kind && x.id === own);
  }, [item, kind, id, state.content]);

  const showBar = dirty || id === 'new' || busy || uploads > 0 || error !== '';
  useEffect(() => {
    // Save and Undo go away once used: keep the keyboard's place on the page
    if (!showBar && document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
  }, [showBar]);

  if (!item) return <p className="empty">This no longer exists. <a href={linkTo(kind)}>Back to {KIND_TITLES[kind]}</a></p>;
  const list = isListKind(kind) ? (item as ListItem) : null;
  const service = kind === 'services' ? (item as Service) : null;
  const range = sub !== undefined ? service?.ranges[Number(sub)] : undefined;
  const name = list ? (isNew && !itemNameTyped(list) ? `New ${LISTS[kind as keyof typeof LISTS].one}` : itemName(kind, list)) : KIND_TITLES[kind];

  // a link to the public page only when visitors can open it now
  const onSite = !list || state.shown.includes(`${kind}/${id}`);

  const save = async () => {
    if (busy || uploads > 0) return;
    setBusy(true); setError('');
    try {
      if (isNew && isListKind(kind)) {
        const added = await api.add(kind, item as ListItem);
        onDirty(false);
        await reload();
        window.location.replace(linkTo(kind, added.id, range ? Number(sub) : undefined));
      } else {
        const saved = await api.save(kind, id, item, rev);
        setRev(saved.rev); setStart(saved.item as Item);
        // the saved copy has addresses for new ranges; anything typed since pressing Save stays as typed
        setItem((now) => (now === item ? (saved.item as Item) : now));
        await reload();
      }
      say('Saved. Press Publish at the top when you are ready.');
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  const remove = async () => {
    if (!isListKind(kind)) return;
    setBusy(true); setDeleting(false); setError('');
    try {
      await api.remove(kind, id, rev);
      onDirty(false);
      await reload();
      window.location.replace(linkTo(kind));
      say(`${name} deleted. The website changes when you publish.`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const at = range ? Number(sub) : undefined;
  const pageUrl = onSite ? `${state.siteUrl}${pageOf(kind, id)}` : null;
  // moving around inside the form while a photo is on its way could lose the photo
  const holdForUpload = (e: MouseEvent) => {
    if (uploads === 0 || !(e.target as Element).closest('a[href^="#"], [data-waits]')) return;
    e.preventDefault(); e.stopPropagation();
    say('Wait a moment, the photo is still uploading');
  };

  return (
    <form onClickCapture={holdForUpload} className={`edit${isNew ? ' is-new' : ''}`} onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <header className="edit__head">
        {list && (
          <nav className="crumbs" aria-label="Breadcrumb">
            <a href={linkTo(kind)}>{KIND_TITLES[kind]}</a>
            {range && <><ChevronRight size={16} aria-hidden="true" /><a href={linkTo(kind, id)}>{name}</a></>}
          </nav>
        )}
        <h1 ref={heading} tabIndex={-1}>{range ? range.name.en || 'New range' : name}</h1>
        {!list && <p>{kind === 'home' ? 'The first things visitors read.' : 'Used everywhere on the website: the footer, the contact page and every WhatsApp button.'}</p>}
      </header>

      <SidePanel kind={kind} id={id} item={list} service={service} at={at} issues={issues} onSite={onSite} isNew={isNew} pageUrl={pageUrl} onVisible={(visible) => list && setItem({ ...list, visible })} />

      <div className="edit__main">
        <UploadCount value={countUpload}>
          <div className="editor" inert={busy && isNew}>
            <Form kind={kind} item={item} content={state.content} sub={sub} id={id} set={setItem} />
          </div>
        </UploadCount>
        {list && !isNew && !range && <button type="button" className="link link--danger" disabled={busy} onClick={() => setDeleting(true)}><Trash2 size={16} aria-hidden="true" />Delete {name}</button>}
        {showBar && (
          <footer className="savebar">
            <p role={error ? 'alert' : undefined} className={error ? 'error' : undefined}>{error || (isNew && !dirty ? 'Fill in what you can. You can finish it later.' : 'You have changes that are not saved.')}</p>
            {dirty && !busy && !isNew && <button type="button" className="link" onClick={() => setItem(start)}>Undo</button>}
            <button className="btn" type="submit" disabled={busy || uploads > 0 || (!dirty && !isNew)}>{uploads > 0 ? 'Photo uploading…' : busy ? 'Saving…' : 'Save'}</button>
          </footer>
        )}
      </div>
      {deleting && (
        <Dialog title={`Delete ${name}?`} onClose={() => setDeleting(false)} actions={<>
          <button type="button" className="btn btn--plain" onClick={() => setDeleting(false)}>Keep it</button>
          <button type="button" className="btn btn--danger" onClick={() => void remove()}>Delete</button>
        </>}><p>It leaves the website when you next publish. If you only want it out of sight for now, turn off "Show on the website" instead.</p></Dialog>
      )}
    </form>
  );
}

const itemNameTyped = (x: ListItem): boolean => ('title' in x ? x.title.en : 'question' in x ? x.question.en : x.name.en).trim() !== '';
