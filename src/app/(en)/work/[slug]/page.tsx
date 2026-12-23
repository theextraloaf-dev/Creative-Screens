import { notFound } from 'next/navigation';
import { JobPage } from '@/components/JobPage';
import { jobs } from '@/data/jobs';

export function generateStaticParams() {
  return jobs.map((j) => ({ slug: j.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const job = jobs.find((j) => j.slug === slug);
  if (!job) return {};
  return { title: `${job.en.title} | Creative Screens`, description: job.en.line, ...(job.sample && { robots: { index: false, follow: true } }) };   // placeholders stay out of search
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!jobs.some((j) => j.slug === slug)) notFound();
  return <JobPage locale="en" slug={slug} />;
}
