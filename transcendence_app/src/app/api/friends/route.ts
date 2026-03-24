
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/friend";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    let body: any;
    // Safely parse JSON from the request.
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
    }

    // TODO:Validate required fields.
    // check if fiels are non-empty strings, if not return 400 with error message
    // check if user ids are valid uuids, if not return 400 with error message
    // check if the users are not already friends, if they are return 409 with error message
    // check if users are not the same, if they are return 400 with error message
    // check if users exist, if not return 404 with error message

    try {
        const friendship = await prisma.friend.create({
            data: {
                userId: body.idUser,
                friendId: body.idFriend,
            }
        });
        return NextResponse.json(friendship, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to create friendship" }, { status: 500 });
    }


}