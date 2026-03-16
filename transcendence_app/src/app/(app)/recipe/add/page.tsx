import checkUserLoggedIn from "@/lib/authCookie";
import { AppButton } from "@/components/reusable-components/AppButton";

export default async function AddRecipePage() {
  await checkUserLoggedIn();

  return (
    <div className="min-h-screen space-y-6 bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
      <AppButton href="/my_recipes">Back to My Recipes</AppButton>
      <div className="rounded-2xl bg-white/70 p-6 text-center shadow-sm">
        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">Add a Recipe</h1>
        <p className="mt-3 text-slate-700">Recipe creation form is coming soon.</p>
      </div>
    </div>
  );
}
