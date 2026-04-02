/**
 * Search input section for the user-browser page.
 * It renders the controlled input used to update the page-level search state.
 */
import FormInput from "../../../components/reusable-components/InputField";

interface UserSearchInputProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
}

export default function UserSearchInput({ searchTerm, onSearchChange }: UserSearchInputProps) {
  return (
    <div className="mx-auto w-full max-w-xl space-y-2">
      <h2 className="text-center text-3xl font-bold text-gray-800">Search for registered users</h2>
      <FormInput
        label="Search by username"
        name="search"
        placeholder="Search by username..."
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
        className="sr-only"
        classNameInput="w-full rounded-xl bg-white px-4 py-2.5 text-blue-500 outline-none transition focus:text-blue-800 font-bold"
      />
    </div>
  );
}
