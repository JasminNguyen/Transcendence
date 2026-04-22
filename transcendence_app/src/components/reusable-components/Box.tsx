interface BoxProps {
  label: string;
  onClick?: (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => void;
  selected?: boolean;
  className?: string;
  title?: string;
}

export const Box: React.FC<BoxProps> = ({
  label,
  onClick,
  selected = false,
  className = "",
  title,
}) => {
  return (
    <div
      title={title}
      onClick={onClick}
      className={`
        cursor-pointer
        px-4 py-2 rounded-full text-sm font-medium
        transition-all duration-200
        select-none
        ${selected ? "bg-blue-600 text-white" : "bg-blue-100 text-blue-800 hover:bg-blue-200"}
        ${className}
      `}
    >
      {label}
    </div>
  );
};
