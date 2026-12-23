/* The short forms: a client, a question, the home page and the contact details. */
import { Plus } from 'lucide-react';
import type { Client, Home, Question, Settings } from '../../../content/schema.ts';
import { removeAt, replaceAt } from '../lists.ts';
import { Card, Pair, Text, Toggle } from '../ui/Fields.tsx';
import { PhotoField } from '../ui/Photo.tsx';

export function ClientForm({ client, onChange }: { client: Client; onChange: (c: Client) => void }) {
  return (
    <Card title="Client">
      <PhotoField label="Logo" hint="A PNG with a clear or white background works best. Without one, the name shows. Only add a client who has agreed to it." whole src={client.logo || undefined} onChange={(logo) => onChange({ ...client, logo })} onRemove={() => onChange({ ...client, logo: '' })} />
      <Pair label="Name" value={client.name} onChange={(name) => onChange({ ...client, name })} max={80} />
    </Card>
  );
}

export function QuestionForm({ question: q, onChange }: { question: Question; onChange: (q: Question) => void }) {
  return (
    <Card title="Question and answer">
      <Pair label="Question" value={q.question} onChange={(question) => onChange({ ...q, question })} max={200} />
      <Pair label="Answer" value={q.answer} onChange={(answer) => onChange({ ...q, answer })} max={800} long />
      <Toggle label="This is still a sample answer" hint='The website says "Sample answers" until this is off for every question.' checked={q.sample} onChange={(sample) => onChange({ ...q, sample })} />
    </Card>
  );
}

export function HomeForm({ home, onChange }: { home: Home; onChange: (h: Home) => void }) {
  return (
    <>
      <Card title="Top strip" note="The thin dark line at the very top of every page.">
        <Pair label="Text" hint="Put {curly brackets} around the words to highlight in green." value={home.topBar} onChange={(topBar) => onChange({ ...home, topBar })} max={90} />
      </Card>
      <Card title="Opening headline" note="The very large words over the film. Keep each line to two or three short words.">
        <Pair label="First line" value={home.headlineStart} onChange={(headlineStart) => onChange({ ...home, headlineStart })} max={24} />
        <Pair label="Second line" value={home.headlineEnd} onChange={(headlineEnd) => onChange({ ...home, headlineEnd })} max={24} />
        <Pair label="Text under the headline" value={home.intro} onChange={(intro) => onChange({ ...home, intro })} max={240} long />
      </Card>
    </>
  );
}

const MAX_PHONES = 6;

export function SettingsForm({ settings: s, onChange }: { settings: Settings; onChange: (s: Settings) => void }) {
  const social = (key: keyof Settings['socials'], label: string) =>
    <Text label={label} type="url" max={300} placeholder={`https://${key}.com/…`} value={s.socials[key]} onChange={(v) => onChange({ ...s, socials: { ...s.socials, [key]: v.trim() } })} />;
  return (
    <>
      <Card title="Phone and email">
        <Text label="WhatsApp number" hint="Every WhatsApp button and the quote form send here." type="tel" max={30} value={s.whatsapp} onChange={(whatsapp) => onChange({ ...s, whatsapp })} />
        {s.phones.map((p, i) => (
          <div className="with-remove" key={i}>
            <Text label={s.phones.length > 1 ? `Phone number ${i + 1}` : 'Phone number'} type="tel" max={30} value={p} onChange={(v) => onChange({ ...s, phones: replaceAt(s.phones, i, v) })} />
            {s.phones.length > 1 && <button type="button" className="link" aria-label={`Remove phone number ${i + 1}`} onClick={() => onChange({ ...s, phones: removeAt(s.phones, i) })}>Remove</button>}
          </div>
        ))}
        {s.phones.length < MAX_PHONES && <button type="button" className="btn btn--small btn--plain" onClick={() => onChange({ ...s, phones: [...s.phones, ''] })}><Plus size={16} aria-hidden="true" />Add a phone number</button>}
        <Text label="Email" type="email" max={120} value={s.email} onChange={(email) => onChange({ ...s, email: email.trim() })} />
      </Card>
      <Card title="Address and hours">
        <Pair label="Address" hint="Without an Arabic address, the English one shows on both." value={s.address} onChange={(address) => onChange({ ...s, address })} max={200} arabicOptional />
        <Pair label="Opening hours" value={s.hours} onChange={(hours) => onChange({ ...s, hours })} max={120} />
      </Card>
      <Card title="Social media" note="Paste the full address of each page. Leave one empty and it will not show.">
        {social('instagram', 'Instagram')}{social('facebook', 'Facebook')}{social('linkedin', 'LinkedIn')}{social('tiktok', 'TikTok')}
      </Card>
    </>
  );
}
