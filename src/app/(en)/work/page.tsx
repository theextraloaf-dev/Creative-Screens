import { WorkPage } from '@/components/WorkPage';
import { messages } from '@/i18n';
import { pageMetadata } from '@/lib/meta';
import { realJobs } from '@/lib/seo';

const m = messages('en');

export const metadata = pageMetadata('work', 'en', { title: m.meta.workTitle, description: m.pages.work.lead, noindex: realJobs.length === 0 });

export default function Page() {
  return <WorkPage locale="en" />;
}
