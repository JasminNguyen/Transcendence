import { ProfileSection } from "@/components/user/ProfileSection";
import {
  privateDataFields,
  personalInfoFields,
  preferencesFields,
} from "./profileFields";

/**
 * Keep the user type minimal here.
 *
 * Why:
 * - This component only needs the fields it displays.
 * - The "real" user type can be defined near your auth/db layer,
 *   but your UI shouldn't be forced to import DB types.
 */
export type ProfileUser = {
  username?: string;
  email?: string;
  name?: string;
  dateOfBirth?: Date | string | null;
  country?: string;
  city?: string;
  dietaryPreference?: string;
  preferredServings?: string | number;
};

type Props = {
  user: ProfileUser;
};

export default function ProfilePageView({ user }: Props) {
  return (
    <>
      <div className="text-center mt-6 space-y-6 ">
        <h1 className="text-4xl font-extrabold text-slate-900 sm:text-5xl">
          User Profile
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Manage your personal info, optional details, and preferences.
        </p>
      </div>

      <div className="mt-6 space-y-6 grid gap-8 md:grid-cols-[380px_1fr]">
        <div className="flex h-full flex-col items-center space-y-8 rounded-2xl bg-blue-200 px-4 py-10 shadow-lg sm:px-6 md:px-10">
          <h2 className="text-center font-extrabold text-4xl text-pink-300 sm:text-5xl md:text-5xl">
            Avatar
          </h2>

          <div className="w-full max-w-xl space-y-6">
            <div className="flex justify-center">
              <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-slate-100 text-5xl font-semibold text-slate-500">
                {user?.name?.[0]?.toUpperCase() ?? "U"}
              </div>
            </div>

            <div className="space-y-2">
              <label className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-slate-900 outline-none transition hover:bg-slate-50 focus-within:border-slate-900 focus-within:ring-2 focus-within:ring-slate-200">
                Change avatar
                <input type="file" className="hidden" accept="image/*" />
              </label>
            </div>
          </div>
        </div>

        <div className="w-full">
          <ProfileSection
            title="Account information"
            fields={privateDataFields}
            user={user}
          />
        </div>
      </div>

      <div className="mt-6 space-y-6">
        <ProfileSection title="Personal details" fields={personalInfoFields} user={user} />
        <ProfileSection title="Your Preferences" fields={preferencesFields} user={user} />
      </div>
    </>
  );
}

