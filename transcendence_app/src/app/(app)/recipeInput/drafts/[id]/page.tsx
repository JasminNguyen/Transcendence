export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import DraftView, { type DraftJson } from "./DraftView";

export default async function DraftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) notFound();

  const draftRecord = await prisma.recipeDraft.findUnique({ where: { id } });
  if (!draftRecord) notFound();

  return (
    <DraftView
      draftId={id}
      initialStatus={draftRecord.status}
      initialDraft={draftRecord.draft as DraftJson | null}
    />
  );
}
