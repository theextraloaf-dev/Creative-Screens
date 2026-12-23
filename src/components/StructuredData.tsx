import { scriptJson } from '@/lib/script-json';

interface Props {
  data: object | object[];
}

/** Facts for search engines (schema.org), invisible on the page. */
export function StructuredData({ data }: Props) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: scriptJson(data) }} />;
}
