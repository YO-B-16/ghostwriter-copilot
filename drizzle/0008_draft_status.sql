CREATE TYPE "public"."draft_status" AS ENUM('draft', 'approved', 'rejected');--> statement-breakpoint
ALTER TABLE "drafts" ADD COLUMN "status" "draft_status" DEFAULT 'draft' NOT NULL;--> statement-breakpoint
ALTER TABLE "drafts" ADD COLUMN "approved_at" timestamp with time zone;