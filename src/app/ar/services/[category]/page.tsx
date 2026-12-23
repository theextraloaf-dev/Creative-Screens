import { notFound } from 'next/navigation';
import { CategoryPage } from '@/components/CategoryPage';
import { subCategories } from '@/data/sub-categories';
import { categoryMetadata } from '@/lib/service-meta';

export function generateStaticParams() {
  return Object.keys(subCategories).map((category) => ({ category }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  return categoryMetadata('ar', category);
}

export default async function Page({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (!subCategories[category]) notFound();
  return <CategoryPage locale="ar" category={category} />;
}
