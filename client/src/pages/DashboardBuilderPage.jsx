import { useParams } from 'react-router-dom';

export default function DashboardBuilderPage() {
  const { id } = useParams();

  return (
    <section>
      <h1>Dashboard {id}</h1>
      <p className="muted">The 3-step builder comes in Phase 4.</p>
    </section>
  );
}
