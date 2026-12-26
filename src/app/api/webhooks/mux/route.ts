// Mux webhook - Mux calls this when an upload or video changes
// src\app\api\webhooks\mux\route.ts
//
// Set up in Mux: Settings -> Webhooks -> https://<your site>/api/webhooks/mux,
// and put that webhook's Signing Secret in MUX_WEBHOOK_SECRET.
//
// Every message is checked against that secret first; anything that isn't genuinely
// from Mux is rejected. Updates use the full-access database client because this is a
// trusted server job with no signed-in user.

import { db } from "@/db"
import { applyVideoUpdate } from "@/lib/lessons/service"
import { deleteAsset, getAssetState, readWebhook } from "@/lib/video"

export async function POST(request: Request) {
  const body = await request.text() // the raw text, exactly as sent, so the signature can be checked

  let event: Awaited<ReturnType<typeof readWebhook>>
  try {
    event = await readWebhook(body, request.headers)
  } catch {
    return new Response("Invalid signature", { status: 400 })
  }

  try {
    switch (event.type) {
      case "video.upload.asset_created": {
        const upload = event.data
        if (upload.asset_id) {
          await db.transaction((tx) =>
            applyVideoUpdate(tx, { uploadId: upload.id }, { state: "processing", assetId: upload.asset_id! }),
          )
        }
        break
      }
      case "video.asset.ready":
      case "video.asset.errored": {
        const asset = event.data
        const state = await getAssetState(asset.id)
        const matched = await db.transaction((tx) =>
          applyVideoUpdate(tx, { assetId: asset.id, uploadId: asset.upload_id ?? null }, state),
        )
        // No lesson uses this video any more (it was replaced or deleted mid-upload)
        if (matched === 0 && event.type === "video.asset.ready") await deleteAsset(asset.id)
        break
      }
      case "video.upload.errored":
      case "video.upload.cancelled": {
        const upload = event.data
        await db.transaction((tx) =>
          applyVideoUpdate(tx, { uploadId: upload.id }, { state: "error", message: event.type === "video.upload.cancelled" ? "The upload was cancelled." : "The upload didn't finish." }),
        )
        break
      }
    }
  } catch (error) {
    console.error("[mux webhook]", event.type, error)
    return new Response("Error", { status: 500 }) // Mux will try again later
  }

  return Response.json({ received: true })
}
