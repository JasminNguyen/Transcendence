/**
 * GET /api/drafts/[id]/generate
 * Server-Sent Events (SSE) endpoint that runs AI generation for a GENERATING draft and streams deltas back.
 * On complete, saves the final draft to the DB and sets status to COMPLETE.
 * If draft is already COMPLETE, returns a no-op Server-Sent Events (SSE) event immediately.
 */
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";
import { getDraftForUser } from "@/lib/recipe-input/getDraftForUser";
import { streamDraftFromText } from "@/lib/recipe-input/draftGenerator";
import { buildUnitLookup, resolveDraftUnits } from "@/lib/recipe-input/draftGenerator.resolveUnit";
import type { DraftGenerationResult } from "@/lib/recipe-input/draftGenerator.types";
import { Prisma, DraftStatus } from "@prisma/client";

/**
 * Builds a ReadableStream that synchronously emits the given SSE events then closes.
 * Used for early-exit responses (COMPLETE, FAILED) that don't need streaming.
 */
function makeStaticSseStream(...events: object[]): ReadableStream {
  return new ReadableStream({
    start(controller) {
      for (const event of events) {
        controller.enqueue(`data: ${JSON.stringify(event)}\n\n`);
      }
      controller.enqueue("data: [DONE]\n\n");
      controller.close();
    },
  });
}

/**
 * Marks the draft as FAILED, sends an error SSE event, and closes the stream.
 * Swallows DB errors so the stream always closes cleanly.
 */
async function failStream(
  id: string,
  controller: ReadableStreamDefaultController,
  send: (event: object) => void,
  code: string,
  message: string
): Promise<void> {
  await prisma.recipeDraft
    .update({ where: { id }, data: { status: DraftStatus.FAILED } })
    .catch(() => {});
  send({ type: "error", code, message });
  controller.enqueue("data: [DONE]\n\n");
  controller.close();
}

/**
 * Resolves unit strings against the DB lookup, then persists the enriched draft to COMPLETE status.
 * @param id RecipeDraft.id to update.
 * @param draftResult Generation result containing the draft and provider metadata.
 * @param unitLookup Pre-built unit lookup map from buildUnitLookup.
 */
async function persistDraftResult(
  id: string,
  draftResult: DraftGenerationResult,
  unitLookup: Map<string, number>
): Promise<void> {
  const enrichedDraft = resolveDraftUnits(draftResult.draft, unitLookup);
  await prisma.recipeDraft.update({
    where: { id },
    data: {
      draft: enrichedDraft as Prisma.InputJsonValue,
      confidence: Number.isFinite(enrichedDraft.confidence) ? enrichedDraft.confidence : null,
      issues: enrichedDraft.issues as Prisma.InputJsonValue,
      model: draftResult.model,
      promptVersion: draftResult.promptVersion,
      providerResponseMeta: draftResult.providerResponseMeta as Prisma.InputJsonValue,
      status: DraftStatus.COMPLETE,
    },
  });
}

/**
 * Server-Sent Events (SSE) endpoint that drives AI generation for a draft in GENERATING status.
 * Streams delta events (type: "delta", text) as JSON arrives from OpenAI,
 * then persists the final DraftRecipe and sets status to COMPLETE.
 *
 * Early-exit cases:
 * - COMPLETE: emits a single "already_complete" event (client should reload the draft).
 * - FAILED: emits an error event immediately.
 *
 * On completion, resolves unit strings against the DB unit table before saving.
 * If the draft is rejected (NOT_A_RECIPE), status is set to FAILED.
 *
 * @param req Incoming request (used only for auth cookie).
 * @param params.id The RecipeDraft.id to generate for.
 * @returns Server-Sent Events (SSE) stream (Content-Type: text/event-stream).
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const { draft: draftRecord, notFound, forbidden } = await getDraftForUser(id, user.id);
  if (notFound) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (forbidden) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const sseHeaders = { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" };

  if (draftRecord.status === DraftStatus.COMPLETE) {
    return new Response(makeStaticSseStream({ type: "already_complete" }), { headers: sseHeaders });
  }

  if (draftRecord.status === DraftStatus.FAILED) {
    return new Response(
      makeStaticSseStream({
        type: "error",
        code: "DRAFT_FAILED",
        message: "Draft generation previously failed.",
      }),
      { headers: sseHeaders }
    );
  }

  const units = await prisma.unit.findMany({
    select: { id: true, symbol: true, name: true, aliases: true },
  });
  const unitLookup = buildUnitLookup(units);

  const cleanedText = draftRecord.rawInput.cleanedText ?? draftRecord.rawInput.rawText;

  const stream = new ReadableStream({
    async start(controller) {
      function send(event: object) {
        controller.enqueue(`data: ${JSON.stringify(event)}\n\n`);
      }

      try {
        for await (const event of streamDraftFromText(cleanedText)) {
          if (event.type === "delta") {
            send({ type: "delta", text: event.text });
          } else if (event.type === "error") {
            await failStream(id, controller, send, event.code, event.message);
            return;
          } else if (event.type === "complete") {
            const draftResult = (event as { _result?: DraftGenerationResult })._result;

            if (!draftResult) {
              await failStream(
                id,
                controller,
                send,
                "MISSING_RESULT",
                "Generation completed without result data."
              );
              return;
            }

            if (draftResult.rejected) {
              await failStream(
                id,
                controller,
                send,
                "NOT_A_RECIPE",
                "Input is not a cooking recipe."
              );
              return;
            }

            await persistDraftResult(id, draftResult, unitLookup);
            send({ type: "complete" });
            controller.enqueue("data: [DONE]\n\n");
            controller.close();
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await failStream(id, controller, send, "STREAM_ERROR", message);
      }
    },
  });

  return new Response(stream, { headers: sseHeaders });
}
