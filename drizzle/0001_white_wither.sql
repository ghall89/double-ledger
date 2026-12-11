ALTER TABLE "journal_entry" ADD COLUMN "replaces_id" uuid;--> statement-breakpoint
ALTER TABLE "journal_entry" ADD COLUMN "voided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "journal_entry" ADD CONSTRAINT "journal_entry_replaces_id_journal_entry_id_fk" FOREIGN KEY ("replaces_id") REFERENCES "public"."journal_entry"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "journal_entry_replaces_id_idx" ON "journal_entry" USING btree ("replaces_id");