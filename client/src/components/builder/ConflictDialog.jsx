import { useEffect, useRef } from 'react';
import { formatUnsavedChanges, timeAgo } from '../../utils/format.js';
import { STEPS } from './Stepper.jsx';

const ROWS = [
  ['Device', (version) => version.deviceLabel],
  ['Last change', (version) => timeAgo(version.updatedAt)],
  ['Step', (version) => `${version.workflowStep}. ${STEPS[version.workflowStep - 1]}`],
  ['Unsaved', (version) => formatUnsavedChanges(version.unsavedChangeCount)],
  ['Widgets', (version) => version.draft.widgets.length],
];

// Both devices changed this dashboard, and only the user knows which to keep.
export default function ConflictDialog({ conflict, onResolve }) {
  const ref = useRef(null);

  // showModal() also blocks the page behind it and keeps the focus inside.
  function open() {
    if (!ref.current.open) ref.current.showModal();
  }
  useEffect(open, []);

  return (
    // Escape closes a dialog, but syncing can't go on without a choice: reopen.
    <dialog ref={ref} className="conflict-dialog" aria-labelledby="conflict-title" onClose={open}>
      <h2 id="conflict-title">This dashboard was changed on another device</h2>
      <p>Choose which version to continue with. The other version will be lost.</p>
      <table>
        <thead>
          <tr>
            <td />
            <th scope="col">This device</th>
            <th scope="col">Other device</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([label, show]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{show(conflict.local)}</td>
              <td>{show(conflict.remote)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="conflict-actions">
        <button type="button" className="button" onClick={() => onResolve('local')}>
          Keep this device's
        </button>
        <button type="button" className="button secondary" onClick={() => onResolve('remote')}>
          Use the other device's
        </button>
      </div>
    </dialog>
  );
}
