//POST - /api/2FA/disable - route to disable 2FA
import checkUserLoggedIn from "@/lib/authCookie";
import {prisma} from "@/lib/prisma"; //prisma client to talk to db
import {NextResponse} from "next/server"


export async function POST(){
    const user = await checkUserLoggedIn();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorTemp: null,
      },
    });

    await prisma.recoveryCode.deleteMany({
      where: { userId: user.id },
    });

    return NextResponse.json({ success: true });
}