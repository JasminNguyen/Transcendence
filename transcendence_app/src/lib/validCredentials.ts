import bcrypt from "bcrypt"; //for hash function for pw
import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses

/**
 * brief - helper function to validate the user's credentials and return the user object if valid, or an error response if not
 * @param username_email 
 * @param password 
 * @returns the user object if the credentials are valid, or a JSON response with an error message if not
 */
export default async function validateCredentials(username_email: string, password: string) {

    //find user in the database by username or email
    const user = await prisma.user.findFirst({
        //return the first user row matching the criteria, or null if no match is found
        where: {
          OR: [
            //at least one of these must match
            { username: username_email.trim() }, //match rows where username equals the provided username_email
            { email: username_email.toLowerCase().trim() }, //email gets normalized to lowercase before matching, since we also store it in lowercase in the db
          ],
        },
      });

      if (!user) { //if no user was found with the provided username/email, return an error response
        return null; //credentials are invalid, but we will handle the error response in the calling function, so just return null here
      }
      // 5. Check if the password is correct
      const isPasswordValid = await bcrypt.compare(password, user.password); 
      if (!isPasswordValid) {
        return null; //credentials are invalid, but we will handle the error response in the calling function, so just return null here
      }
    
    return user;
}