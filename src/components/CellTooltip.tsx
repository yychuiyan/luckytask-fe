import { type ReactNode, useCallback, useRef, useState } from "react";

interface CellTooltipProps {
  content: string | null | undefined;
  children?: ReactNode;
  className?: string;
  maxWidth?: string;
}

/**
 * Lightweight hover tooltip for table cells with truncated text.
 * Only shows tooltip when content overflows.
 */
export default function CellTooltip({
  content,
  children,
  className = "",
  maxWidth,
}: CellTooltipProps) {
  const [show, setShow] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const cellRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = useCallback(() => {
    if (!content) return;
    const el = cellRef.current;
    if (!el) return;
    // Only show tooltip if text is actually truncated
    if (el.scrollWidth <= el.clientWidth) return;

    const rect = el.getBoundingClientRect();
    timerRef.current = setTimeout(() => {
      setPosition({ x: rect.left + rect.width / 2, y: rect.top - 8 });
      setShow(true);
    }, 400);
  }, [content]);

  const handleMouseLeave = useCallback(() => {
    clearTimeout(timerRef.current);
    setShow(false);
  }, []);

  return (
    <>
      <div
        ref={cellRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`truncate ${className}`}
        style={maxWidth ? { maxWidth } : undefined}
      >
        {children ?? content}
      </div>

      {show && content && (
        <div
          className="fixed z-50 px-3 py-2 text-xs leading-relaxed text-white bg-zinc-800 dark:bg-zinc-200 dark:text-zinc-800 rounded-lg shadow-xl pointer-events-none animate-in fade-in zoom-in-95 duration-150 max-w-xs whitespace-pre-wrap break-words"
          style={{
            left: position.x,
            top: position.y,
            transform: "translate(-50%, -100%)",
          }}
        >
          {content}
          {/* Arrow */}
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 rotate-45 bg-zinc-800 dark:bg-zinc-200" />
        </div>
      )}
    </>
  );
}
