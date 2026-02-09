type signInStyle = {
	colorBackground?: string;
	colorTitle?: string;
	textTitle?: string; 
	textDescription?: string;
	colorButton?: string;
	textButton?: string;
};


export function SignInSection({
  colorBackground = "bg-orange-100",
  colorTitle = "text-pink-300",
  textTitle = "Sign in now !",
  textDescription = "News and update directly in your mailbox !",
  colorButton = "bg-green-200 hover:bg-green-300",
  textButton = "Sign in",
}: SignInStyle) {
  return (
    <section
      id="signup"
      className={`text-center rounded-xl p-10 ${colorBackground}`} >
      <h2 className={`text-3xl font-bold mb-4 ${colorTitle}`}>
        {textTitle}
      </h2>

      <p className="mb-6 text-gray-700">
        {textDescription}
      </p>

      <button
        className={`text-gray-800 px-6 py-3 rounded-lg transition ${colorButton}`}
      >
        {textButton}
      </button>
    </section>
  );
}
