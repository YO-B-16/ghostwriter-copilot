CREATE TABLE "app_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"llm_base_url" text,
	"llm_api_key_encrypted" text,
	"llm_model_strong" text,
	"llm_model_cheap" text,
	"llm_supports_thinking" boolean DEFAULT true NOT NULL,
	"input_price_per_m" real,
	"output_price_per_m" real,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
