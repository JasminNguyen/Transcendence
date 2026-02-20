import Link from "next/link";

type SectionStyle = {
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
  textTitle = "Sign in now!",
  textDescription = "News and updates directly in your mailbox!",
  colorButton = "bg-green-200 hover:bg-green-300",
  textButton = "Sign in",
}: SectionStyle) {
  return (
    <section
      id="signup"
      className={`text-center rounded-xl p-10 ${colorBackground}`} >
      <h2 className={`text-3xl font-bold mb-4 ${colorTitle} transition-transform duration-300 hover:scale-105 hover:-rotate-1`}>
        {textTitle}
      </h2>

      <p className="mb-6 text-gray-700">
        {textDescription}
      </p>
      <Link href="/registration" 
   	  className={`px-6 py-3 inline-block rounded-lg font-medium
      	  transition-all duration-300
      	  hover:scale-105 hover:-translate-y-0.5
      	  active:scale-95
          ${colorButton}`} >
          {textButton} 
      </Link>
    </section>
  );
}



export function LogInSection({
  colorBackground = "bg-orange-100",
  colorTitle = "text-pink-300",
  textTitle = "Already member ?",
  textDescription = "",
  colorButton = "bg-green-200 hover:bg-green-300",
  textButton = "Log in", 
}: SectionStyle) {
  return (
    <section
      id="login"
      className={`text-center rounded-xl p-10 ${colorBackground}`} >
      <h2 className={`text-3xl font-bold mb-4 ${colorTitle} transition-transform duration-300 hover:scale-105 hover:-rotate-1`}>
        {textTitle} 
      </h2>

      <p className="mb-6 text-gray-700">
        {textDescription}
      </p>
  <Link href="/login" 
   	  className={`px-6 py-3 inline-block rounded-lg font-medium
      	  transition-all duration-300
      	  hover:scale-105 hover:-translate-y-0.5
      	  active:scale-95
          ${colorButton}`} >
          {textButton} 
      </Link>
    </section>
  );
}


