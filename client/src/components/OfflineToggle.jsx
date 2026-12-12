import { useState } from 'react';
import { setSimulatedOffline } from '../utils/connection.js';

// For demos: cuts this tab off from the server without touching the Wi-Fi.
export default function OfflineToggle() {
  const [checked, setChecked] = useState(false);

  function handleChange(event) {
    setChecked(event.target.checked);
    setSimulatedOffline(event.target.checked);
  }

  return (
    <label className="offline-toggle">
      <input type="checkbox" checked={checked} onChange={handleChange} />
      Simulate offline
    </label>
  );
}
