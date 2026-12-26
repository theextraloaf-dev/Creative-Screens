import { notFound } from 'next/navigation';
import { RangePage } from '@/components/RangePage';
import { subCategories } from '@/data/sub-categories';
import { rangeMetadata } from '@/lib/service-meta';

export function generateStaticParams() {
  return Object.entries(subCategories).flatMap(([category, subs]) => subs.map((range) => ({ category, range })));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string; range: string }> }) {
  const { category, range } = await params;
  return rangeMetadata('en', category, range);
}

export default async function Page({ params }: { params: Promise<{ category: string; range: string }> }) {
  const { category, range } = await params;
  if (!subCategories[category]?.includes(range)) notFound();
  return <RangePage locale="en" category={category} range={range} />;
}
