"use client";

type FieldProps = {
  label: string;
  id: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
};

function Field({
  label,
  id,
  type = "text",
  placeholder,
  required = false,
}: FieldProps) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-xl border border-blue-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-slate-200"
      />
    </div>
  );
}

export function AddRecipeForm() {
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);
   const form = e.currentTarget;
    const res = await fetch("/api/recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
        username: formData.get("username"),
        password: formData.get("password"),
      }),
    });

    if (res.ok) {
      alert("Form submitted! Check table in database.");
      form.reset();
    } else {
      alert("Error submitting form: " + (await res.json()).error);
    }
  }

  return (
  <form onSubmit={handleSubmit} className="mt-8 space-y-5">
    <Field
      label="Full name"
      id="name"
      placeholder="Jane Doe"
      required
    />

    <Field
      label="Email"
      id="email"
      type="email"
      placeholder="you@example.com"
      required
    />

    <Field
      label="Username"
      id="username"
      placeholder="janedoe"
      required
    />

    <Field
      label="Password"
      id="password"
      type="password"
      placeholder="Enter your password"
      required
    />

    <button
      type="submit"
      className="w-full rounded-xl bg-blue-200 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
    >
      Sign up
    </button>
  </form>
);


}
