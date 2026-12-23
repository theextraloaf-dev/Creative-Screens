import type { Service, Work } from '../../../content/schema.ts';
import { move, removeAt } from '../lists.ts';
import { Card, Choice, Pair, Toggle } from '../ui/Fields.tsx';
import { PhotoList } from '../ui/Photo.tsx';

const FIRST_YEAR = 2005;

export function WorkForm({ job, services, onChange }: { job: Work; services: Service[]; onChange: (w: Work) => void }) {
  const years = Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, i) => String(new Date().getFullYear() - i));
  return (
    <>
      <Card title="Photos">
        <PhotoList label="Photos of the job" hint="The main photo shows in the list; the rest on the job's own page." max={20} whole={job.look === 'object'} photos={job.photos.map((src) => ({ src }))}
          onAdd={(srcs) => onChange({ ...job, photos: [...job.photos, ...srcs] })} onRemove={(i) => onChange({ ...job, photos: removeAt(job.photos, i) })} onFirst={(i) => onChange({ ...job, photos: move(job.photos, i, 0) })} />
        <Toggle label="Show the whole product" hint="For a product on a white background. Off: the photo fills the frame, best for photos of a place." checked={job.look === 'object'} onChange={(on) => onChange({ ...job, look: on ? 'object' : 'photo' })} />
      </Card>
      <Card title="About the job">
        <Pair label="Title" hint='What was made, for example "3D letters for a reception wall".' value={job.title} onChange={(title) => onChange({ ...job, title })} max={100} />
        <Pair label="Client" hint='Only name a client who has agreed to it. Otherwise describe them: "A retail chain".' value={job.client} onChange={(client) => onChange({ ...job, client })} max={80} />
        <Pair label="Place" value={job.place} onChange={(place) => onChange({ ...job, place })} max={80} />
        <Pair label="Short line" hint="One sentence with a detail worth knowing." value={job.line} onChange={(line) => onChange({ ...job, line })} max={300} long />
        <div className="two">
          <Choice label="Service" value={job.service} options={[...(services.some((s) => s.slug === job.service) ? [] : [{ value: job.service, label: 'Choose a service' }]), ...services.map((s) => ({ value: s.slug, label: `${s.name.en}${s.visible ? '' : ' (hidden)'}` }))]} onChange={(service) => onChange({ ...job, service })} />
          <Choice label="Year" value={String(job.year)} options={[...(years.includes(String(job.year)) ? [] : [String(job.year)]), ...years].map((y) => ({ value: y, label: y }))} onChange={(y) => onChange({ ...job, year: Number(y) })} />
        </div>
        <Toggle label='Mark as "Sample"' hint="For a placeholder. Turn it off once this is a real job." checked={job.sample} onChange={(sample) => onChange({ ...job, sample })} />
      </Card>
    </>
  );
}
