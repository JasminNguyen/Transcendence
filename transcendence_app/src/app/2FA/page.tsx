import { cookies } from "next/headers"; //importing cookies helper from Next.js to read cookies in this server component
import { redirect } from "next/navigation"; // importing redirect 
/**
 * brief - sets up 2FA (by calling the API route that generates the code + QR Code), renders response from API route (QR Code)
 * params - none
 * returns the UI that allows the user to scan the QR Code
 */

export default async function enableTwoFactorAuth() {

    const cookieStore = await cookies(); //get cookie session so we can send them with the request to the API route
    //call the API route to set up 2FA for this user (generate secret, save to db, return QR code data URL)
    const response = await fetch("http://localhost:3000/api/2FA/setup", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieStore.toString(), //include cookies in the request so that the API route can check if the user is logged in and get their info from the cookie
      },
    }); 

    
    if (
      !response.ok ||
      response.redirected ||
      !response.headers.get("content-type")?.includes("application/json")
    ) {
        redirect("/login"); //if session has expired, I redirect back to login
    }
    const data = await response.json(); //read the JSON response from the API route, which contains { qrDataUrl, otpauth }
  
    //call API route to verify the first 6 digit code (for setup)
    const verifyFirstCode = await fetch("http://localhost:3000/api/2FA/verify",{
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieStore.toString(), //include cookies in the request so that the API route can check if the user is logged in and get their info from the cookie
        },
      },
    );
    

    //MAYBE THIS SHOULD HAPPEN AFTER THE USER ACTUALLY ENABLES 2FA, NOT WHEN THEY FIRST COME TO THE PAGE? 
    /*
    //update the user in the database to set twoFactorEnabled to true
    const updateUser = await prisma.user.update({
      where: { email: user.email }, //get exact user by email (should be unique)
      data: { twoFactorEnabled: true }, //set bool to true
    });
    */



    return (
      <div>
        <h1 className="text-2xl font-bold text-center mt-10">
          Enable Two Factor Authentication
        </h1>
        <img className="mx-auto" src={data.qrDataUrl}></img>
        <h2 className="text-center">
          In order to setup the 2FA follow these steps:
        </h2>
        <p className="text-center">
          1) Scan the QR Code above with your phone.
        </p>
        <p className="text-center">
          2) Save the secret key in your authenticator app of your choice.
        </p>
        <p className="text-center">3) ?? and now</p>
      </div>
    );
}