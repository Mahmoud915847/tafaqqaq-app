import { useEffect, useRef, useState } from 'react';

// true while the focus is on any field inside one wrapper element.
//   const pw = useFocusWithin();
//   <div {...pw.bind}> …fields… </div>        pw.focused is true while the user is in one of them
// Moving from one field to another inside the wrapper keeps it true (no flicker).
//
// When the focus leaves because the mouse was pressed somewhere (for example on a checkbox below the fields), the
// change waits until the button is released. Otherwise whatever folds away would move the page between the press
// and the release, and the click would miss its target.
export function useFocusWithin() {
  const [focused, setFocused] = useState(false);
  const pointerDown = useRef(false);
  const cancelPending = useRef(null);

  useEffect(() => {
    const down = () => { pointerDown.current = true; };
    const up = () => { pointerDown.current = false; };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('pointerup', up, true);
    document.addEventListener('pointercancel', up, true);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('pointerup', up, true);
      document.removeEventListener('pointercancel', up, true);
      cancelPending.current?.();
    };
  }, []);

  const bind = {
    onFocus: () => {
      cancelPending.current?.();   // back in a field before the delayed change ran
      setFocused(true);
    },
    onBlur: (e) => {
      if (e.currentTarget.contains(e.relatedTarget)) return;   // moved to another field of the same group
      if (!pointerDown.current) {
        setFocused(false);
        return;
      }
      // the mouse is still down: change after the release (setTimeout runs after the click event)
      const finish = () => {
        cancelPending.current?.();
        setTimeout(() => setFocused(false), 0);
      };
      cancelPending.current?.();
      document.addEventListener('pointerup', finish, true);
      document.addEventListener('pointercancel', finish, true);
      cancelPending.current = () => {
        document.removeEventListener('pointerup', finish, true);
        document.removeEventListener('pointercancel', finish, true);
        cancelPending.current = null;
      };
    },
  };
  return { focused, bind };
}
