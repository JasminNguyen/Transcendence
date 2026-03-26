/**
 * GET /api/drafts/[id]/generate
 * Server-Sent Events (SSE) endpoint that runs AI generation for a GENERATING draft and streams deltas back.
 * On complete, saves the final draft to the DB and sets status to COMPLETE.
 * If draft is already COMPLETE, returns a no-op Server-Sent Events (SSE) event immediately.
 */
export const dynamic = "force-dynamic";

import { getAuthenticatedUser } from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";
import { getDraftForUser } from "../../_getDraftForUser";
import { streamDraftFromText } from "@/lib/recipeInput/draftGenerator";
import { buildUnitLookup, resolveDraftUnits } from "@/lib/recipeInput/draftGenerator.resolveUnit";
import type { DraftGenerationResult } from "@/lib/recipeInput/draftGenerator.types";
import { Prisma, DraftStatus } from "@prisma/client";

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
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { id } = await params;

  const { draft: draftRecord, notFound, forbidden } = await getDraftForUser(id, user.id);
  if (notFound) {
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }
  if (forbidden) {
    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (draftRecord.status === DraftStatus.COMPLETE) {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(`data: ${JSON.stringify({ type: "already_complete" })}\n\n`);
        controller.enqueue("data: [DONE]\n\n");
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  }

  if (draftRecord.status === DraftStatus.FAILED) {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          `data: ${JSON.stringify({ type: "error", code: "DRAFT_FAILED", message: "Draft generation previously failed." })}\n\n`
        );
        controller.enqueue("data: [DONE]\n\n");
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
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
            await prisma.recipeDraft.update({
              where: { id },
              data: { status: DraftStatus.FAILED },
            });
            send({ type: "error", code: event.code, message: event.message });
            controller.enqueue("data: [DONE]\n\n");
            controller.close();
            return;
          } else if (event.type === "complete") {
            const draftResult = (event as { _result?: DraftGenerationResult })._result;

            if (!draftResult) {
              await prisma.recipeDraft.update({
                where: { id },
                data: { status: DraftStatus.FAILED },
              });
              send({
                type: "error",
                code: "MISSING_RESULT",
                message: "Generation completed without result data.",
              });
              controller.enqueue("data: [DONE]\n\n");
              controller.close();
              return;
            }

            if (draftResult.rejected) {
              await prisma.recipeDraft.update({
                where: { id },
                data: { status: DraftStatus.FAILED },
              });
              send({
                type: "error",
                code: "NOT_A_RECIPE",
                message: "Input is not a cooking recipe.",
              });
              controller.enqueue("data: [DONE]\n\n");
              controller.close();
              return;
            }

            const enrichedDraft = resolveDraftUnits(draftResult.draft, unitLookup);

            await prisma.recipeDraft.update({
              where: { id },
              data: {
                draft: enrichedDraft as Prisma.InputJsonValue,
                confidence: Number.isFinite(enrichedDraft.confidence)
                  ? enrichedDraft.confidence
                  : null,
                issues: enrichedDraft.issues as Prisma.InputJsonValue,
                model: draftResult.model,
                promptVersion: draftResult.promptVersion,
                providerResponseMeta: draftResult.providerResponseMeta as Prisma.InputJsonValue,
                status: DraftStatus.COMPLETE,
              },
            });

            send({ type: "complete" });
            controller.enqueue("data: [DONE]\n\n");
            controller.close();
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await prisma.recipeDraft
          .update({
            where: { id },
            data: { status: DraftStatus.FAILED },
          })
          .catch(() => {});
        send({ type: "error", code: "STREAM_ERROR", message });
        controller.enqueue("data: [DONE]\n\n");
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
    },
  });
}
