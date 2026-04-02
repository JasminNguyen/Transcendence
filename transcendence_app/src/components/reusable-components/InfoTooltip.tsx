type InfoTooltipProps = {
  text: string;
  ariaLabel?: string;
  className?: string;
};

/**
 * Renders a compact info trigger (`i`) with a hover/focus tooltip.
 *
 * Data flow:
 * - `text` is rendered inside the tooltip panel.
 * - `ariaLabel` is applied to the trigger for screen readers.
 * - `className` is merged into the wrapper for local layout tweaks.
 *
 * The component has no state; visibility is controlled purely by CSS
 * (`group-hover` and `group-focus-within`).
 */
export function InfoTooltip({
  text,
  ariaLabel = "More information",
  className = "",
}: InfoTooltipProps) {
  return (
    <span className={`group relative inline-flex align-middle ${className}`}>
      <span
        tabIndex={0}
        aria-label={ariaLabel}
        className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-slate-400 bg-white text-[10px] font-semibold leading-none text-slate-600"
      >
        i
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-20 mt-1 w-56 -translate-x-1/2 rounded-md bg-slate-900 px-2 py-1.5 text-xs font-normal text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}
