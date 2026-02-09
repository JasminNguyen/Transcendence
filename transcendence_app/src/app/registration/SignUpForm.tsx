// "use client";
// import { useState } from "react";

// /**
//         * @brief description
//         *@param [optional]
//         *@return [optional]
//        /**
//  * This is the registration page component for the Transcendence app. It includes a form for users to sign up by providing their name, email, username, and password. The form data is managed using React's useState hook, and upon submission, the data is logged to the console and an alert is shown to the user.
//  * param none
//  * return JSX.Element
//  */
// export default function RegistrationPage() {
//   const [name, setName] = useState("");
//   const [email, setEmail] = useState("");
//   const [username, setUsername] = useState("");
//   const [password, setPassword] = useState("");

//   const handleSubmit = (event: React.FormEvent) => {
//     event.preventDefault();

//     console.log({
//       name,
//       email,
//       username,
//       password,
//     });

//     alert("Form submitted! Check the console.");
//   };

//   return (
//     <div>
//       <h1>Sign up</h1>

//       <form onSubmit={handleSubmit}>
//         <div>
//           <label>
//             Name:
//             <input
//               type="text"
//               value={name}
//               onChange={(e) => setName(e.target.value)}
//             />
//           </label>
//         </div>

//         <div>
//           <label>
//             Email:
//             <input
//               type="email"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//             />
//           </label>
//         </div>

//         <div>
//           <label>
//             Username:
//             <input
//               type="text"
//               value={username}
//               onChange={(e) => setUsername(e.target.value)}
//             />
//           </label>
//         </div>

//         <div>
//           <label>
//             Password:
//             <input
//               type="password"
//               value={password}
//               onChange={(e) => setPassword(e.target.value)}
//             />
//           </label>
//         </div>

//         <button type="submit">Create account</button>
//       </form>
//     </div>
//   );
// }

/*
export function SignupForm() {
  return (
    <form action={signup}>
      <div>
        <label htmlFor="name">Name</label>
        <input id="name" name="name" placeholder="Name" />
      </div>
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" placeholder="Email" />
      </div>
      <div>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" />
      </div>
      <button type="submit">Sign Up</button>
    </form>
  );
}
*/
/**
 * @brief SignUpForm that renders a form for user registration. It includes fields for name, email, username, and password. Upon submission, it sends a POST request to the /api/users endpoint with the form data in JSON format.
 * @param none
 * @returns JSX.Element
 */

"use client";

export function SignUpForm() {
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);

    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
        username: formData.get("username"),
        password: formData.get("password"),
      }),
    });
    
    if(res.ok)
    {
      alert("Form submitted! Check table in database.");
    }
    else 
    {
      alert("Error submitting form: " + (await res.json()).error);
    }
    
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="name" placeholder="Name" />
      <input name="email" type="email" placeholder="Email" />
      <input name="username" placeholder="Username" />
      <input name="password" type="password" placeholder="Password" />
      <button type="submit">Sign up</button>
    </form>
  );
}
