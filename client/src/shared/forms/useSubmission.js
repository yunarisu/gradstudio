import { useEffect, useRef, useState } from 'react';

export function useSubmission() {
  const [pending, setPending] = useState(null);
  const active = useRef(null);

  useEffect(() => () => active.current?.abort(), []);

  async function submit(action, run) {
    if (active.current) return;

    const controller = new AbortController();
    active.current = controller;
    setPending(action);

    try {
      await run(controller.signal);
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setPending(null);
    }
  }

  return { pending, submit };
}
