"use client"
import { useRouter } from "next/navigation";
type RecoveryCodesProps = { // props type for RecoveryCodes component
      recoveryCodes: string[];
    };

/**
 * brief -  displays the recovery codes generated during 2FA setup, these codes are passed as props from the CodeInputForm after successful verification of the 6-digit code during setup
 * @param param0 - an object containing the recovery codes as a string array
 * @returns - a React component that renders the recovery codes in a styled list
 */
export default function displayRecoveryCodes({ recoveryCodes }: RecoveryCodesProps) {
    const router = useRouter();
    return (
        <div>
            <h1 className="text-2xl font-bold text-center mt-10">Your Recovery Codes</h1>
            <p className="text-center mt-4">Please save these recovery codes in a safe place. They can be used to access your account if you lose access to your authenticator app.</p>
            {/*Display the recovery codes in a <list> */}
            <ul className="mt-6 max-w-md mx-auto bg-gray-100 p-4 rounded-lg">
                {
                    recoveryCodes.map((code, index) => (
                        <li key={index} className="text-center font-mono text-lg mb-2 bg-white p-2 rounded">
                            {code}
                        </li>
                    ))}
            </ul>
        </div>
    );
}

