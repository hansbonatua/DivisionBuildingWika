CREATE TABLE "technical_help_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "technical_help_links_name_check" CHECK (length(btrim("technical_help_links"."name")) between 1 and 80),
	CONSTRAINT "technical_help_links_url_check" CHECK (length(btrim("technical_help_links"."url")) between 1 and 2000),
	CONSTRAINT "technical_help_links_url_scheme_check" CHECK ("technical_help_links"."url" ~* '^https://'),
	CONSTRAINT "technical_help_links_sort_order_check" CHECK ("technical_help_links"."sort_order" >= 0)
);
--> statement-breakpoint
ALTER TABLE "technical_help_links" ADD CONSTRAINT "technical_help_links_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "technical_help_links" ADD CONSTRAINT "technical_help_links_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "technical_help_links_name_unique" ON "technical_help_links" USING btree (lower(btrim("name")));--> statement-breakpoint
CREATE INDEX "technical_help_links_sort_idx" ON "technical_help_links" USING btree ("sort_order","created_at","id");--> statement-breakpoint
CREATE INDEX "technical_help_links_created_by_idx" ON "technical_help_links" USING btree ("created_by");