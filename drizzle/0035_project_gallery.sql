CREATE TABLE "project_gallery" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"link" text NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_gallery_name_check" CHECK (length(btrim("project_gallery"."name")) between 1 and 200),
	CONSTRAINT "project_gallery_link_check" CHECK (length(btrim("project_gallery"."link")) between 1 and 2000),
	CONSTRAINT "project_gallery_link_scheme_check" CHECK ("project_gallery"."link" ~* '^https://')
);
--> statement-breakpoint
ALTER TABLE "project_gallery" ADD CONSTRAINT "project_gallery_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_gallery" ADD CONSTRAINT "project_gallery_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "project_gallery_name_unique" ON "project_gallery" USING btree (lower(btrim("name")));--> statement-breakpoint
CREATE INDEX "project_gallery_created_at_idx" ON "project_gallery" USING btree ("created_at","id");--> statement-breakpoint
CREATE INDEX "project_gallery_created_by_idx" ON "project_gallery" USING btree ("created_by");