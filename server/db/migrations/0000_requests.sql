CREATE SCHEMA "cv";
--> statement-breakpoint
CREATE TABLE "cv"."requests" (
	"session_id" uuid PRIMARY KEY NOT NULL,
	"fields" jsonb NOT NULL,
	"updates" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
