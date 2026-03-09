//POST - api/passwordChange
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import validateCredentials from "@/lib/validCredentials";
import { prisma } from "@/lib/prisma"; //importing prisma client to interact with the database 
import {getAuthenticatedUser} from "@/lib/authCookie";
import bcrypt from "bcrypt"; //for hash function

export async function POST(req: Request)
{
    //1. check if user is logged in
    const loggedInUser = await getAuthenticatedUser();
    if (!loggedInUser) {
      return NextResponse.json({ error: "Unauthorized user" }, { status: 401 });
    }

    let body: any;
    
    // 1. Safely parse JSON from the request
    try {
        body = await req.json();
    } catch (error) {
        return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
    }
    
    //2. extract the fields from JSON
    const currentPassword = body.currentPassword;
    const newPassword = body.newPassword;
    const confirmPassword = body.confirmPassword;
    const username = loggedInUser.username; //get username from the authenticated user, not from the request body to prevent tampering

    //3. validate that all required fields are provided and are strings
    if (typeof currentPassword !== "string") {
        return NextResponse.json(
            { error: "Current password is required and must be a string" },
            { status: 400 },
        );
    }

    if (typeof newPassword !== "string") {
        return NextResponse.json(
            { error: "New password is required and must be a string" },
            { status: 400 },
        );
    }

    if (typeof confirmPassword !== "string") {
        return NextResponse.json(
            { error: "Confirm password is required and must be a string" },
            { status: 400 },
        );
    }

     if (typeof username !== "string") {
       return NextResponse.json(
         { error: "Username is required and must be a string" },
         { status: 400 },
       );
     }

    //4. verify current password
    const user = await validateCredentials(username, currentPassword);
    if (!user) {
        return NextResponse.json(
            { error: "The current password you typed in is incorrect" },
            { status: 401 },
        );
    }
    //5. validate new password 
    if (newPassword.length < 6) {
        return NextResponse.json(
            { error: "New password must be at least 6 characters long" },
            { status: 400 },
        );
    }
    //6. confirm both match
    if (newPassword !== confirmPassword) {
        return NextResponse.json(
            { error: "New password and confirm password do not match" },
            { status: 400 },
        );
    }

    //7. if everything is valid, update the password in the database (this will require hashing the new password before storing it)
    const updatedUser = await prisma.user.update({
        where: { username },
        data: { password: await bcrypt.hash(newPassword, 10)}, //hashed new password
    });
    if(!updatedUser) {
        return NextResponse.json(
            { error: "Failed to update password" },
            { status: 500 },
        );
    }
    return NextResponse.json({ message: "Password changed successfully" });
}