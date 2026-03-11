import Link from "next/link";
import { poppins } from "../../styles/fonts";

export function Footer()
{
	return (
    <footer
      className={`${poppins.className} bg-orange-300 text-gray-800 p-6 text-center`}
    >
      © 2026 Bo Bun Bear
      <Link href="/termsAndConditions" className="ml-4 text-gray-600 hover:text-gray-800">
        Terms and Conditions
      </Link>
      <Link href="/privacyPolicy" className="ml-4 text-gray-600 hover:text-gray-800">
        Privacy Policy
      </Link>
    </footer>
  );
}
