//POST - /api/2FA/verify - Verify a 2FA code for the user (used for both setup and login)
import checkUserLoggedIn from "@/lib/authCookie";
export async function POST(req: Request) {
    const user = await checkUserLoggedIn();
    
}
