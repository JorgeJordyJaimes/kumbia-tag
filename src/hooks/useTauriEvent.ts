import { useEffect } from "react";

export function useTauriEvent<T>(
  eventName: string,
  handler: (payload: T) => void
) {
  useEffect(() => {
    let unlisten: (() => void) | undefined;

    const setup = async () => {
      try {
        const { listen } = await import("@tauri-apps/api/event");
        unlisten = await listen<T>(eventName, (event) => {
          handler(event.payload);
        });
      } catch {
        // Ignored outside Tauri
      }
    };

    setup();

    return () => {
      if (unlisten) unlisten();
    };
  }, [eventName, handler]);
}
