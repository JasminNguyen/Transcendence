"use client";
import { useRouter } from "next/navigation";
import displayRecoveryCodes from "./RecoveryCodes";  

export default function CodeInputForm() {
  const router = useRouter();

  async function verifyCodeInput(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Get all input fields
    const inputs = document.querySelectorAll("[data-focus-input-init]");
    const res = await fetch("/api/2FA/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // Collect values from all input fields and concatenate them into a single string
        code: Array.from(inputs)
          .map((input) => (input as HTMLInputElement).value)
          .join(""),
      }),
    });
    if (res.ok) {
      alert("2FA setup successful!");
      //check if login or setup
      const data = await res.json();
      if (data.recoveryCodes) //if recovery codes were returned, then this was a setup and we display the recovery codes
      {
        //alert("recovery codes generated!");
        displayRecoveryCodes(data.recoveryCodes);
      }
    } else {
      alert("Invalid code. Please try again.");
    }
 }
 
  // funcitons to jump to next input after typing a digit
  function focusNext(currentInput: HTMLInputElement) {
    if (currentInput.value.length !== 1) return;

    const nextId = currentInput.dataset.focusInputNext;
    if (!nextId) return;

    const nextInput = document.getElementById(
      nextId,
    ) as HTMLInputElement | null;
    nextInput?.focus();
  }
  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const digit = input.value.replace(/\D/g, "").slice(0, 1);
    input.value = digit;
    if (digit.length === 1) focusNext(input);
  }
  return (
    <div className="mt-10 flex justify-center">
      <form className="max-w-sm mx-auto" onSubmit={verifyCodeInput}>
        <div className="flex mb-2 space-x-2 rtl:space-x-reverse">
          <div>
            <label htmlFor="code-1" className="sr-only">
              First code
            </label>
            <input
              type="text"
              maxLength={1}
              data-focus-input-init
              data-focus-input-next="code-2"
              id="code-1"
              onChange={handleInputChange}
              className="block bg-neutral-secondary-medium border border-default-medium text-heading text-sm rounded-base focus:ring-brand focus:border-brand h-10 w-10 shadow-xs placeholder:text-body"
              required
            />
          </div>
          <div>
            <label htmlFor="code-2" className="sr-only">
              Second code
            </label>
            <input
              type="text"
              maxLength={1}
              data-focus-input-init
              data-focus-input-prev="code-1"
              data-focus-input-next="code-3"
              id="code-2"
              onChange={handleInputChange}
              className="block bg-neutral-secondary-medium border border-default-medium text-heading text-sm rounded-base focus:ring-brand focus:border-brand h-10 w-10 shadow-xs placeholder:text-body"
              required
            />
          </div>
          <div>
            <label htmlFor="code-3" className="sr-only">
              Third code
            </label>
            <input
              type="text"
              maxLength={1}
              data-focus-input-init
              data-focus-input-prev="code-2"
              data-focus-input-next="code-4"
              id="code-3"
              onChange={handleInputChange}
              className="block bg-neutral-secondary-medium border border-default-medium text-heading text-sm rounded-base focus:ring-brand focus:border-brand h-10 w-10 shadow-xs placeholder:text-body"
              required
            />
          </div>
          <div>
            <label htmlFor="code-4" className="sr-only">
              Fourth code
            </label>
            <input
              type="text"
              maxLength={1}
              data-focus-input-init
              data-focus-input-prev="code-3"
              data-focus-input-next="code-5"
              id="code-4"
              onChange={handleInputChange}
              className="block bg-neutral-secondary-medium border border-default-medium text-heading text-sm rounded-base focus:ring-brand focus:border-brand h-10 w-10 shadow-xs placeholder:text-body"
              required
            />
          </div>
          <div>
            <label htmlFor="code-5" className="sr-only">
              Fifth code
            </label>
            <input
              type="text"
              maxLength={1}
              data-focus-input-init
              data-focus-input-prev="code-4"
              data-focus-input-next="code-6"
              id="code-5"
              onChange={handleInputChange}
              className="block bg-neutral-secondary-medium border border-default-medium text-heading text-sm rounded-base focus:ring-brand focus:border-brand h-10 w-10 shadow-xs placeholder:text-body"
              required
            />
          </div>
          <div>
            <label htmlFor="code-6" className="sr-only">
              Sixth code
            </label>
            <input
              type="text"
              maxLength={1}
              data-focus-input-init
              data-focus-input-prev="code-5"
              id="code-6"
              onChange={handleInputChange}
              className="block bg-neutral-secondary-medium border border-default-medium text-heading text-sm rounded-base focus:ring-brand focus:border-brand h-10 w-10 shadow-xs placeholder:text-body"
              required
            />
          </div>
        </div>
        <button
          className="mt-5 block mx-auto h-10 w-18 rounded-md border border-transparent bg-slate-800 px-3 text-center text-sm font-bold text-white transition-all shadow-md hover:bg-slate-700 hover:shadow-lg focus:bg-slate-700 focus:shadow-none active:bg-slate-700 active:shadow-none disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none"
          type="submit"
        >
          Verify
        </button>
      </form>
    </div>
  );
}
