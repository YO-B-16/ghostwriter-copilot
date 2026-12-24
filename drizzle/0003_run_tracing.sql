ALTER TABLE "runs" ADD COLUMN "brief_id" uuid;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "purpose" "purpose";--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "channel" "channel";--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "variants" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "cost_usd" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "metadata" jsonb;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_brief_id_briefs_id_fk" FOREIGN KEY ("brief_id") REFERENCES "public"."briefs"("id") ON DELETE set null ON UPDATE no action;