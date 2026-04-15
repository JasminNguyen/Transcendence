import { Box } from "./Box";

interface MultiFilterGroupProps {
  options: string[];
  selected: string[];
  onSelect: (values: string[]) => void;
  className?: string;
}

export const MultiFilterGroup: React.FC<MultiFilterGroupProps> = ({
  options,
  selected = [],
  onSelect,
  className = "",
}) => {
  const toggle = (option: string) => {
    if (selected.includes(option)) {
      onSelect(selected.filter((s) => s !== option));
    } else {
      onSelect([...selected, option]);
    }
  };

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((option) => (
        <Box
          key={option}
          label={option}
          selected={selected.includes(option)}
          onClick={() => toggle(option)}
        />
      ))}
    </div>
  );
};
