import { BrandPage } from '@/components/BrandPage';
import { brands } from '@/data/brands';
import { brandMetadata } from '@/lib/service-meta';

export const generateStaticParams = () => brands.map((b) => ({ brand: b.slug }));

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }) {
  return brandMetadata('ar', (await params).brand);
}

export default async function Page({ params }: { params: Promise<{ brand: string }> }) {
  return <BrandPage locale="ar" slug={(await params).brand} />;
}
