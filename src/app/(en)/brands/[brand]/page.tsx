import { BrandPage } from '@/components/BrandPage';
import { brands } from '@/data/brands';
import { brandMetadata } from '@/lib/service-meta';

export const generateStaticParams = () => brands.map((b) => ({ brand: b.slug }));

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }) {
  return brandMetadata('en', (await params).brand);
}

export default async function Page({ params }: { params: Promise<{ brand: string }> }) {
  return <BrandPage locale="en" slug={(await params).brand} />;
}
