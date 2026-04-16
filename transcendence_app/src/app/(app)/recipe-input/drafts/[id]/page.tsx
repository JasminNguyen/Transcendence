export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import checkUserLoggedIn from "@/lib/authCookie";
import DraftView, { type DraftJson } from "./DraftView";

export default async function DraftPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await checkUserLoggedIn();
  const { id } = await params;
  if (!id) notFound();

  const draftRecord = await prisma.recipeDraft.findUnique({
    where: { id },
    include: { rawInput: true },
  });
  if (!draftRecord) notFound();

  if (draftRecord.rawInput.createdById !== user.id) notFound();

  return (
    <DraftView
      draftId={id}
      initialStatus={draftRecord.status}
      initialDraft={draftRecord.draft as DraftJson | null}
    />
  );
}
