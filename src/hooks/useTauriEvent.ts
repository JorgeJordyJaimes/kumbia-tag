import { useEffect, useRef } from "react";

export function useTauriEvent<T>(
  eventName: string,
  handler: (payload: T) => void
) {
  const savedHandler = useRef(handler);

  useEffect(() => {
    savedHandler.current = handler;
  }, [handler]);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    let isCancelled = false;

    const setup = async () => {
      try {
        const { listen } = await import("@tauri-apps/api/event");
        const fn = await listen<T>(eventName, (event) => {
          savedHandler.current(event.payload);
        });
        if (isCancelled) {
          fn();
        } else {
          unlisten = fn;
        }
      } catch {
        // Ignored outside Tauri
      }
    };

    setup();

    return () => {
      isCancelled = true;
      if (unlisten) unlisten();
    };
  }, [eventName]);
}
