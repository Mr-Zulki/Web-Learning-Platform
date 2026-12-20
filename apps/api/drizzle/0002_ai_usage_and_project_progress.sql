CREATE TABLE "ai_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"usage_date" date NOT NULL,
	"used_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_usage_count_non_negative_check" CHECK ("ai_usage"."used_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "project_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"project_id" text NOT NULL,
	"step_id" text NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_progress_project_id_check" CHECK (length("project_progress"."project_id") BETWEEN 1 AND 120),
	CONSTRAINT "project_progress_step_id_check" CHECK (length("project_progress"."step_id") BETWEEN 1 AND 120)
);
--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "project_progress" ADD CONSTRAINT "project_progress_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "ai_usage_user_date_idx" ON "ai_usage" USING btree ("user_id","usage_date");
--> statement-breakpoint
CREATE UNIQUE INDEX "project_progress_user_project_step_idx" ON "project_progress" USING btree ("user_id","project_id","step_id");
--> statement-breakpoint
CREATE INDEX "project_progress_user_idx" ON "project_progress" USING btree ("user_id");
--> statement-breakpoint
ALTER TABLE "ai_usage" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "project_progress" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "ai_usage_select_own" ON "ai_usage" AS PERMISSIVE FOR SELECT TO "authenticated" USING (auth.uid() = user_id);
--> statement-breakpoint
CREATE POLICY "project_progress_select_own" ON "project_progress" AS PERMISSIVE FOR SELECT TO "authenticated" USING (auth.uid() = user_id);
--> statement-breakpoint
CREATE POLICY "project_progress_insert_own" ON "project_progress" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (auth.uid() = user_id);
--> statement-breakpoint
CREATE POLICY "project_progress_update_own" ON "project_progress" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
--> statement-breakpoint
CREATE POLICY "project_progress_delete_own" ON "project_progress" AS PERMISSIVE FOR DELETE TO "authenticated" USING (auth.uid() = user_id);
--> statement-breakpoint
DROP POLICY IF EXISTS "profiles_update_own" ON "profiles";
