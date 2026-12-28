import { useEffect, useState, type CSSProperties } from "react";

// Follow the visible screen, including when the mobile keyboard is open.
export function useDialogViewport(open: boolean): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({ maxHeight: "92dvh" });
  useEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    const update = () => {
      const height = viewport?.height ?? window.innerHeight;
      const inset = Math.max(0, window.innerHeight - height - (viewport?.offsetTop ?? 0));
      const gap = window.innerWidth >= 640 ? 24 : 0;
      setStyle({ maxHeight: Math.max(0, height - gap - 16), bottom: inset + gap });
    };
    update();
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [open]);
  return style;
}