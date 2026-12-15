CREATE TABLE "project_archives" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"year" integer NOT NULL,
	"drive_url" text NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_archives_name_check" CHECK (length(btrim("project_archives"."name")) between 1 and 200),
	CONSTRAINT "project_archives_year_check" CHECK ("project_archives"."year" between 2000 and 2100),
	CONSTRAINT "project_archives_drive_url_check" CHECK (length(btrim("project_archives"."drive_url")) between 1 and 2000),
	CONSTRAINT "project_archives_drive_url_scheme_check" CHECK ("project_archives"."drive_url" ~* '^https://(drive\.google\.com|docs\.google\.com)/')
);
--> statement-breakpoint
ALTER TABLE "project_archives" ADD CONSTRAINT "project_archives_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_archives" ADD CONSTRAINT "project_archives_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "project_archives_year_name_unique" ON "project_archives" USING btree ("year",lower(btrim("name")));--> statement-breakpoint
CREATE INDEX "project_archives_year_idx" ON "project_archives" USING btree ("year","created_at","id");--> statement-breakpoint
CREATE INDEX "project_archives_created_by_idx" ON "project_archives" USING btree ("created_by");