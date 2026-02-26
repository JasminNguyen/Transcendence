//POST - /api/2FA/verify - Verify a 2FA code for the user (used for both setup and login)
import checkUserLoggedIn from "@/lib/authCookie";
import {NextResponse} from "next/server"
import verifyTotp from "@/lib/2FA/verify"

export async function POST(req: Request) {
    const user = await checkUserLoggedIn();
    const { code } = await req.json(); //get 6-digit code from JSON

    //verify code
    const result  = await verifyTotp(String(code), String(user.twoFactorTemp || null));
    if (!result.valid) {
      return NextResponse.json({ error: "Invalid code" }, { status: 400 });
    }
    return NextResponse.json({ success: true });

}
