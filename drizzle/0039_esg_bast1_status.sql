ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_1_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_2_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_3_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_4_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_5_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_6_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_7_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_8_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_9_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_10_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_11_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" DROP CONSTRAINT "pea_month_12_status_check";--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_1_status_check" CHECK ("project_esg_assessments"."month_1_status" is null or "project_esg_assessments"."month_1_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_2_status_check" CHECK ("project_esg_assessments"."month_2_status" is null or "project_esg_assessments"."month_2_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_3_status_check" CHECK ("project_esg_assessments"."month_3_status" is null or "project_esg_assessments"."month_3_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_4_status_check" CHECK ("project_esg_assessments"."month_4_status" is null or "project_esg_assessments"."month_4_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_5_status_check" CHECK ("project_esg_assessments"."month_5_status" is null or "project_esg_assessments"."month_5_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_6_status_check" CHECK ("project_esg_assessments"."month_6_status" is null or "project_esg_assessments"."month_6_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_7_status_check" CHECK ("project_esg_assessments"."month_7_status" is null or "project_esg_assessments"."month_7_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_8_status_check" CHECK ("project_esg_assessments"."month_8_status" is null or "project_esg_assessments"."month_8_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_9_status_check" CHECK ("project_esg_assessments"."month_9_status" is null or "project_esg_assessments"."month_9_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_10_status_check" CHECK ("project_esg_assessments"."month_10_status" is null or "project_esg_assessments"."month_10_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_11_status_check" CHECK ("project_esg_assessments"."month_11_status" is null or "project_esg_assessments"."month_11_status" in ('Complete','Half','BAST 1'));--> statement-breakpoint
ALTER TABLE "project_esg_assessments" ADD CONSTRAINT "pea_month_12_status_check" CHECK ("project_esg_assessments"."month_12_status" is null or "project_esg_assessments"."month_12_status" in ('Complete','Half','BAST 1'));