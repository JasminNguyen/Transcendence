import checkUserLoggedIn from "@/lib/authCookie"; //get helper function
import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import QRCode from "qrcode"; //library for generating QR codes in React

/**
 * brief - 
 * params - none
 * @returns 
 */
export  default async function enableTwoFactorAuth() {
    
    const user = await checkUserLoggedIn(); // get the currently logged in user, this function will also redirect to login page if not logged in
    
    //server generates secret and QR code for the user to scan with their 2FA app (e.g. Google Authenticator)
    







    //MAYBE THIS SHOULD HAPPEN AFTER THE USER ACTUALLY ENABLES 2FA, NOT WHEN THEY FIRST COME TO THE PAGE? 
    /*
    //update the user in the database to set twoFactorEnabled to true
    const updateUser = await prisma.user.update({
      where: { email: user.email }, //get exact user by email (should be unique)
      data: { twoFactorEnabled: true }, //set bool to true
    });
    */



    return (
        <h1 className="text-2xl font-bold text-center mt-10">Enable Two Factor Authentication</h1>
    )
}