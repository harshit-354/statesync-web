const LABELS = {
  synced: 'Synced ✓',
  saving: 'Saving…',
  offline: 'Offline — changes saved locally',
  error: 'Sync failed — changes saved locally',
  conflict: 'Conflict',
};

// role="status" makes a screen reader announce it when it changes.
export default function SyncStatus({ status }) {
  return (
    <span className={`sync-status ${status}`} role="status">
      {LABELS[status]}
    </span>
  );
}
