import { useEffect, useState } from 'react';

const USER_INPUT = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

// Scrolls back to a saved position. Returns true once it has finished.
// Charts load after the page opens, so at first the page is too short to scroll
// that far. Try again each time it grows, but never fight the user: give up as
// soon as they touch anything.
export function useRestoreScroll(scrollY) {
  const [done, setDone] = useState(scrollY === 0);

  useEffect(() => {
    if (done) return;

    const finish = () => setDone(true);
    const observer = new ResizeObserver(() => {
      window.scrollTo(0, scrollY);
      // Browsers may round the position, so allow a pixel of difference.
      if (Math.abs(window.scrollY - scrollY) <= 1) finish();
    });
    observer.observe(document.body); // Also calls back once straight away.
    USER_INPUT.forEach((type) => window.addEventListener(type, finish));

    return () => {
      observer.disconnect();
      USER_INPUT.forEach((type) => window.removeEventListener(type, finish));
    };
  }, [done, scrollY]);

  return done;
}
