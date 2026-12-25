import { BrandsPage } from '@/components/BrandsPage';
import { brandsMetadata } from '@/lib/service-meta';

export const metadata = brandsMetadata('en');

export default function Page() {
  return <BrandsPage locale="en" />;
}
