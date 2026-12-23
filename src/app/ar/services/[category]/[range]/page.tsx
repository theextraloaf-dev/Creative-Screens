import { notFound } from 'next/navigation';
import { RangePage } from '@/components/RangePage';
import { ranges } from '@/data/ranges';
import { ONE_PAGE } from '@/data/service-pages';
import { subCategories } from '@/data/sub-categories';
import { messages } from '@/i18n';

export function generateStaticParams() {
  return Object.entries(subCategories).filter(([category]) => !ONE_PAGE.has(category)).flatMap(([category, subs]) => subs.map((range) => ({ category, range })));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string; range: string }> }) {
  const { category, range } = await params;
  const cat = messages('ar').services.items.find((s) => s.slug === category);
  const at = subCategories[category]?.indexOf(range) ?? -1;
  if (!cat || at < 0) return {};
  return { title: `${cat.makes[at]} | ${cat.name} | Creative Screens`, description: ranges[`${category}/${range}`]?.intro.ar ?? cat.line };
}

export default async function Page({ params }: { params: Promise<{ category: string; range: string }> }) {
  const { category, range } = await params;
  if (ONE_PAGE.has(category) || !subCategories[category]?.includes(range)) notFound();
  return <RangePage locale="ar" category={category} range={range} />;
}
