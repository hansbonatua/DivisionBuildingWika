CREATE TABLE "stakeholder" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"contact_person" text NOT NULL,
	"portfolio_url" text NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stakeholder_name_check" CHECK (length(btrim("stakeholder"."name")) between 1 and 200),
	CONSTRAINT "stakeholder_type_check" CHECK ("stakeholder"."type" in ('Tenaga Ahli','Konsultan','BIM Modeller')),
	CONSTRAINT "stakeholder_contact_person_check" CHECK (length(btrim("stakeholder"."contact_person")) between 1 and 500),
	CONSTRAINT "stakeholder_portfolio_url_check" CHECK (length(btrim("stakeholder"."portfolio_url")) between 1 and 2000),
	CONSTRAINT "stakeholder_portfolio_url_scheme_check" CHECK ("stakeholder"."portfolio_url" ~* '^https?://')
);
--> statement-breakpoint
ALTER TABLE "stakeholder" ADD CONSTRAINT "stakeholder_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stakeholder" ADD CONSTRAINT "stakeholder_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "stakeholder_name_unique" ON "stakeholder" USING btree (lower(btrim("name")));--> statement-breakpoint
CREATE INDEX "stakeholder_created_at_idx" ON "stakeholder" USING btree ("created_at","id");--> statement-breakpoint
CREATE INDEX "stakeholder_created_by_idx" ON "stakeholder" USING btree ("created_by");