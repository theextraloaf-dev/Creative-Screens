import type { ReactNode } from 'react';
import type { Locale } from '@/i18n';
import { ServicesMenu } from '../light/parts';

/* The agency-grid page root: the framed column the sections sit in. data-agency starts the agency motion
   (src/scripts/agency/index.js); data-light keeps the shared job lightbox and Services menu working
   (src/scripts/light/dialogs.js, started by Behaviors.tsx). */
export function AgencyPage({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <div className="ag-frame" data-agency data-light>
      <ServicesMenu locale={locale} />
      {children}
    </div>
  );
}

/** A section's head: the mono label, the title, and an optional lead or action beside it. */
export function SectionHead({ id, label, title, lead, split = false, center = false, as: T = 'h2', children }: {
  id: string; label: string; title: ReactNode; lead?: string; split?: boolean; center?: boolean; as?: 'h1' | 'h2'; children?: ReactNode;
}) {
  return (
    <div className={`ag-head${split ? ' ag-head--split' : ''}${center ? ' ag-head--center' : ''}`}>
      <div>
        <p className="ag-label" data-reveal="fade">{label}</p>
        {/* the title rises letter by letter (src/scripts/agency/index.js) */}
        <T id={id} className="ag-h2">{title}</T>
      </div>
      {(lead || children) && (
        <div className="ag-head__side" data-reveal="up" data-delay="0.2">
          {lead && <p className="ag-lead">{lead}</p>}
          {children}
        </div>
      )}
    </div>
  );
}
