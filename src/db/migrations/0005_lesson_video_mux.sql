ALTER TABLE "lesson_videos" ADD COLUMN "provider_upload_id" text;--> statement-breakpoint
ALTER TABLE "lesson_videos" ADD COLUMN "playback_id" text;--> statement-breakpoint
ALTER TABLE "lesson_videos" ADD COLUMN "error_message" text;--> statement-breakpoint
ALTER TABLE "lesson_videos" ADD COLUMN "aspect_ratio" text;--> statement-breakpoint
CREATE INDEX "lesson_videos_upload_idx" ON "lesson_videos" USING btree ("provider_upload_id");--> statement-breakpoint
CREATE INDEX "lesson_videos_asset_idx" ON "lesson_videos" USING btree ("provider_asset_id");