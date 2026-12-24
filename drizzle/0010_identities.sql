CREATE TABLE "identities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"company" text,
	"slug" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
INSERT INTO "identities" ("id", "name", "company", "slug")
VALUES ('11111111-1111-4111-8111-111111111111', 'Daniel Okafor', 'Northline Systems', 'daniel-okafor');
--> statement-breakpoint
ALTER TABLE "app_settings" ADD COLUMN "active_identity_id" uuid;
--> statement-breakpoint
INSERT INTO "app_settings" ("id", "active_identity_id")
VALUES (1, '11111111-1111-4111-8111-111111111111')
ON CONFLICT ("id") DO UPDATE SET "active_identity_id" = EXCLUDED."active_identity_id";
--> statement-breakpoint
DROP INDEX "profiles_type_unique";
--> statement-breakpoint
ALTER TABLE "chat_sessions" ADD COLUMN "identity_id" uuid;
--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "identity_id" uuid;
--> statement-breakpoint
ALTER TABLE "sources" ADD COLUMN "identity_id" uuid;
--> statement-breakpoint
UPDATE "chat_sessions" SET "identity_id" = '11111111-1111-4111-8111-111111111111';
--> statement-breakpoint
UPDATE "profiles" SET "identity_id" = '11111111-1111-4111-8111-111111111111';
--> statement-breakpoint
UPDATE "sources" SET "identity_id" = '11111111-1111-4111-8111-111111111111';
--> statement-breakpoint
ALTER TABLE "chat_sessions" ALTER COLUMN "identity_id" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "profiles" ALTER COLUMN "identity_id" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "sources" ALTER COLUMN "identity_id" SET NOT NULL;
--> statement-breakpoint
DROP INDEX "sources_hash_unique";
--> statement-breakpoint
CREATE UNIQUE INDEX "identities_slug_unique" ON "identities" USING btree ("slug");
--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_identity_type_unique" ON "profiles" USING btree ("identity_id","type");
--> statement-breakpoint
CREATE UNIQUE INDEX "sources_identity_hash_unique" ON "sources" USING btree ("identity_id","content_hash");
--> statement-breakpoint
CREATE INDEX "chat_sessions_identity_idx" ON "chat_sessions" USING btree ("identity_id");
--> statement-breakpoint
CREATE INDEX "sources_identity_idx" ON "sources" USING btree ("identity_id");
--> statement-breakpoint
ALTER TABLE "app_settings" ADD CONSTRAINT "app_settings_active_identity_id_identities_id_fk" FOREIGN KEY ("active_identity_id") REFERENCES "public"."identities"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "chat_sessions" ADD CONSTRAINT "chat_sessions_identity_id_identities_id_fk" FOREIGN KEY ("identity_id") REFERENCES "public"."identities"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_identity_id_identities_id_fk" FOREIGN KEY ("identity_id") REFERENCES "public"."identities"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_identity_id_identities_id_fk" FOREIGN KEY ("identity_id") REFERENCES "public"."identities"("id") ON DELETE cascade ON UPDATE no action;
