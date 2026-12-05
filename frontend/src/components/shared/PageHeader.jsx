import { DashHeader } from './PageKit';

/** Site-wide page header — same look as dashboard pages (navy title, muted subtitle, actions). */
export function PageHeader({ title, accent, subtitle, actions, eyebrow }) {
  return (
    <div>
      {eyebrow && <div className="mb-2">{eyebrow}</div>}
      <DashHeader title={title} accent={accent} subtitle={subtitle} actions={actions} />
    </div>
  );
}
