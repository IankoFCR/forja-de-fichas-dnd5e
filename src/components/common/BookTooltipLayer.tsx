import { useEffect, useRef, useState } from "react";

interface TooltipState {
  visible: boolean;
  text: string;
  top: number;
  left: number;
}

export function BookTooltipLayer() {
  const [tip, setTip] = useState<TooltipState>({
    visible: false,
    text: "",
    top: 0,
    left: 0,
  });
  const tipRef = useRef<HTMLDivElement>(null);
  const activeTargetRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;

    const hideTip = () => {
      activeTargetRef.current = null;
      setTip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    };

    const showTip = (target: HTMLElement) => {
      const text = target.getAttribute("data-tooltip");
      if (!text) {
        hideTip();
        return;
      }
      activeTargetRef.current = target;
      const tipEl = tipRef.current;
      const rect = target.getBoundingClientRect();
      const tipWidth = tipEl?.offsetWidth || 180;
      const tipHeight = tipEl?.offsetHeight || 28;
      const gap = 8;

      let top = rect.top - tipHeight - gap;
      if (top < 8) {
        top = rect.bottom + gap;
      }
      let left = rect.left + rect.width / 2 - tipWidth / 2;
      left = Math.max(8, Math.min(left, window.innerWidth - tipWidth - 8));

      setTip({
        visible: true,
        text,
        top: Math.round(top),
        left: Math.round(left),
      });
    };

    const onMouseOver = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest?.("[data-tooltip]") as HTMLElement | null;
      if (target) {
        if (target !== activeTargetRef.current) showTip(target);
      } else if (activeTargetRef.current) {
        hideTip();
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      if (!activeTargetRef.current) return;
      const related = (e.relatedTarget as HTMLElement | null)?.closest?.("[data-tooltip]");
      if (related !== activeTargetRef.current) {
        hideTip();
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      const target = (e.target as HTMLElement | null)?.closest?.("[data-tooltip]") as HTMLElement | null;
      if (target) showTip(target);
    };

    document.addEventListener("mouseover", onMouseOver);
    document.addEventListener("mouseout", onMouseOut);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", hideTip);
    document.addEventListener("scroll", hideTip, true);
    document.addEventListener("mousedown", hideTip);

    return () => {
      document.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseout", onMouseOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", hideTip);
      document.removeEventListener("scroll", hideTip, true);
      document.removeEventListener("mousedown", hideTip);
    };
  }, []);

  // Re-adjust position once tip text updates and ref has exact dimensions
  useEffect(() => {
    if (!tip.visible || !activeTargetRef.current || !tipRef.current) return;
    const rect = activeTargetRef.current.getBoundingClientRect();
    const tipRect = tipRef.current.getBoundingClientRect();
    const gap = 8;
    let top = rect.top - tipRect.height - gap;
    if (top < 8) {
      top = rect.bottom + gap;
    }
    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - tipRect.width - 8));
    const nextTop = Math.round(top);
    const nextLeft = Math.round(left);
    if (nextTop !== tip.top || nextLeft !== tip.left) {
      setTip((prev) => ({ ...prev, top: nextTop, left: nextLeft }));
    }
  }, [tip.visible, tip.text, tip.top, tip.left]);

  return (
    <div
      ref={tipRef}
      className={`ui-tooltip${tip.visible ? " visible" : ""}`}
      role="tooltip"
      style={{ top: `${tip.top}px`, left: `${tip.left}px` }}
    >
      {tip.text}
    </div>
  );
}
