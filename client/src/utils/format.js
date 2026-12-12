// "3 unsaved changes", "1 unsaved change" or "no unsaved changes".
export function formatUnsavedChanges(count) {
  return `${count || 'no'} unsaved ${count === 1 ? 'change' : 'changes'}`;
}

// "just now", "3 min ago", "2 h ago", and a full date after a day.
export function timeAgo(date, now = Date.now()) {
  // Also covers a negative result, when the server's clock is ahead of ours.
  const minutes = Math.floor((now - new Date(date)) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} h ago` : `on ${new Date(date).toLocaleString()}`;
}
