"use client";

import { useState } from "react";
/**
        * @brief description
        *@param [optional]
        *@return [optional]
       /**
 * This is the registration page component for the Transcendence app. It includes a form for users to sign up by providing their name, email, username, and password. The form data is managed using React's useState hook, and upon submission, the data is logged to the console and an alert is shown to the user.
 * param none
 * return JSX.Element
 
 */
export default function RegistrationPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    console.log({
      name,
      email,
      username,
      password,
    });

    alert("Form submitted! Check the console.");
  };

  return (
    <div>
      <h1>Sign up</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label>
            Name:
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        </div>

        <div>
          <label>
            Email:
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        </div>

        <div>
          <label>
            Username:
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
        </div>

        <div>
          <label>
            Password:
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </div>

        <button type="submit">Create account</button>
      </form>
    </div>
  );
}
