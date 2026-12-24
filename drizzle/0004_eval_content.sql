ALTER TABLE "eval_cases" ADD COLUMN "content" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "eval_cases" ADD COLUMN "model" text;--> statement-breakpoint
ALTER TABLE "eval_cases" ADD COLUMN "cost_usd" real DEFAULT 0 NOT NULL;