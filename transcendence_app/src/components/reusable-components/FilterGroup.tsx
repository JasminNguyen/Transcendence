import { Box } from "./Box"

interface FilterGroupProps {
  options: string[];
  selected?: string | null;
  onSelect: (value: string | null) => void;
  className?: string;
}

export const FilterGroup: React.FC<FilterGroupProps> = ({
  options,
  selected = null,
  onSelect,
  className = "",
}) => {
  return (
    <div className={`flex  flex-wrap gap-2 ${className}`}>
      {options.map((option) => (
        <Box
          key={option}
          label={option}
          selected={option === selected}
          onClick={() => onSelect(option === selected ? null : option)}
        />
      ))}
    </div>
  );
};


