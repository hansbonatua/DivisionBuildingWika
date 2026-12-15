ALTER TABLE "master_projects" DROP CONSTRAINT "master_projects_year_check";--> statement-breakpoint
ALTER TABLE "master_projects" ADD COLUMN "status" text DEFAULT 'finish' NOT NULL;--> statement-breakpoint
ALTER TABLE "master_projects" ADD CONSTRAINT "master_projects_status_check" CHECK ("master_projects"."status" in ('finish','on_progress'));--> statement-breakpoint
ALTER TABLE "master_projects" ADD CONSTRAINT "master_projects_year_check" CHECK ("master_projects"."year" between 2000 and 2100);