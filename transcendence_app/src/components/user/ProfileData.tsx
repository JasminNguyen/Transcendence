import FormInput from "@/components/ReusableComponents/InputField";

type UserProfileData = {
  username?: string | null;
  email?: string | null;
  name?: string | null;
};

type Props = {
  user?: UserProfileData | null;
};

export function PrivateDataReq({ user }: Props) {
  return (
    <div className="flex flex-col items-center space-y-8 bg-blue-200 py-10 px-4 sm:px-6 md:px-10 rounded-2xl shadow-lg">
      <h3 className="text-center font-extrabold text-4xl sm:text-5xl md:text-6xl text-pink-300">
        Your private data
      </h3>
      <div className="w-full max-w-xl space-y-6">
        <FormInput
          label="Username"
          name="username"
          required
          value={user?.username ?? ""}
        />
        <FormInput
          label="Email"
          name="email"
          type="email"
          required
          value={user?.email ?? ""}
        />
        <FormInput
          label="Name"
          name="name"
          required
          value={user?.name ?? ""}
        />
      </div>
    </div>
  );
}

export function PrivateDataOpt({ user }: Props) {
  return (
    <div className="flex flex-col items-center space-y-8 bg-blue-200 py-10 px-4 sm:px-6 md:px-10 rounded-2xl shadow-lg">
      <h3 className="text-center font-extrabold text-4xl sm:text-5xl md:text-6xl text-pink-300">
        Additional information (optional)
      </h3>
    </div>
  );
}

export function UserPreferences({ user }: Props) {
  return (
    <div className="flex flex-col items-center space-y-8 bg-blue-200 py-10 px-4 sm:px-6 md:px-10 rounded-2xl shadow-lg">
      <h3 className="text-center font-extrabold text-4xl sm:text-5xl md:text-6xl text-pink-300">
        Your Preferences
      </h3>
    </div>
  );
}