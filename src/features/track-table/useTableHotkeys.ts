import { useEffect } from "react";
import { useLibraryStore } from "../../stores/useLibraryStore";

export function useTableHotkeys() {
  const { selectAll, clearSelection } = useLibraryStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+A / Cmd+A -> Select all
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        const target = e.target as HTMLElement;
        if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
          return; // Allow standard select all in inputs
        }
        e.preventDefault();
        selectAll(true);
      }

      // Escape -> Clear selection
      if (e.key === "Escape") {
        clearSelection();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectAll, clearSelection]);
}
