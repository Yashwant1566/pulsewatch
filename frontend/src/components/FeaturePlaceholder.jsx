import { Icon } from './Icons';
import PageHeader from './PageHeader';

export default function FeaturePlaceholder({ eyebrow, title, description, icon, detail }) {
  return (
    <section>
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <div className="placeholder-panel">
        <div className="placeholder-icon"><Icon name={icon} size={24} /></div>
        <span className="status-pill status-pill-muted">Coming in a later phase</span>
        <h2>{detail || `${title} will appear here`}</h2>
        <p>
          The backend API for this section has not been added yet. This view will connect to real
          PulseWatch data when that phase is ready.
        </p>
      </div>
    </section>
  );
}
