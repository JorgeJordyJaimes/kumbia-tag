import React, { useRef, useState, useEffect } from "react";

export const HoverMarqueeText: React.FC<{
  text: string;
  className?: string;
  title?: string;
}> = ({ text, className = "", title }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [isOverflowing, setIsOverflowing] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [overflowDistance, setOverflowDistance] = useState<number>(0);

  const measure = () => {
    if (containerRef.current && textRef.current) {
      const containerWidth = containerRef.current.clientWidth;
      const textWidth = textRef.current.scrollWidth;
      const diff = textWidth - containerWidth;
      if (diff > 2) {
        setIsOverflowing(true);
        setOverflowDistance(diff + 12);
      } else {
        setIsOverflowing(false);
        setOverflowDistance(0);
      }
    }
  };

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [text]);

  // Duración dinámica proporcional a la longitud del desplazamiento
  const scrollDuration = Math.max(1.8, overflowDistance / 35);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => {
        measure();
        setIsHovered(true);
      }}
      onMouseLeave={() => setIsHovered(false)}
      className={`overflow-hidden whitespace-nowrap relative min-w-0 ${className}`}
      title={title || text}
    >
      <span
        ref={textRef}
        style={{
          display: "inline-block",
          transform: isHovered && isOverflowing ? `translateX(-${overflowDistance}px)` : "translateX(0px)",
          transition:
            isHovered && isOverflowing
              ? `transform ${scrollDuration}s cubic-bezier(0.25, 0.1, 0.25, 1)`
              : "transform 0.4s ease-out",
        }}
        className="will-change-transform truncate-none"
      >
        {text}
      </span>
    </div>
  );
};
