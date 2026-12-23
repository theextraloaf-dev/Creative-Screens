import { notFound } from 'next/navigation';
import { JobPage } from '@/components/JobPage';
import { jobs } from '@/data/jobs';
import { jobMetadata } from '@/lib/service-meta';

export function generateStaticParams() {
  return jobs.map((j) => ({ slug: j.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return jobMetadata('ar', slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!jobs.some((j) => j.slug === slug)) notFound();
  return <JobPage locale="ar" slug={slug} />;
}
