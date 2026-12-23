import { Fragment } from 'react';
import { site } from '@/config/site';

/* The phone lines, each a link that dials its own full number. */
export function PhoneLinks() {
  return (
    <span className="ltr">
      {site.phones.map((p, i) => <Fragment key={p.tel}>{i > 0 && ' / '}<a href={`tel:${p.tel}`}>{p.display}</a></Fragment>)}
    </span>
  );
}
