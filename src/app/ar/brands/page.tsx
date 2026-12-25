import { BrandsPage } from '@/components/BrandsPage';
import { brandsMetadata } from '@/lib/service-meta';

export const metadata = brandsMetadata('ar');

export default function Page() {
  return <BrandsPage locale="ar" />;
}
