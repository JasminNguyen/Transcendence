type ArrowButtonProps = {
  direction: "left" | "right";
  size?: number;
  color?: string;
  onClick: () => void;
};

/*create an arrow to navigave,
 * you have to send the function that it trigger with onclick
<<<<<<<< HEAD:transcendence_app/src/components/reusableComponents/Arrow.tsx
 * exemple in landingPageSections/RecipesSection.tsx
========
 * exemple in landing-page-sections/RecipesSection.tsx
>>>>>>>> origin/main:transcendence_app/src/components/reusable-components/Arrow.tsx
*/

export function ArrowButton({
  direction,
  size = 24,
  color = "bg-pink-200",
  onClick,
}: ArrowButtonProps) {
  const pathD = direction === "left" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7";
  const ariaLabel = direction === "left" ? "Scroll left" : "Scroll right";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${color} p-3 rounded-full hover:bg-pink-300 transition
    transition-all duration-300
    hover:scale-[1.02]
    active:scale-90
    `}
      aria-label={ariaLabel}
    >
      <svg
        className="text-white"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        width={size}
        height={size}
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={pathD} />
      </svg>
    </button>
  );
}

