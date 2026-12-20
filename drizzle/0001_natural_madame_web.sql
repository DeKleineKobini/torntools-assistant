CREATE TABLE `extension_status` (
	`version` text NOT NULL,
	`store` text NOT NULL,
	`status` text NOT NULL,
	`info` text,
	`changed_by` text,
	`changed_at` integer,
	`last_checked_at` integer,
	`last_check_failed` integer,
	PRIMARY KEY(`version`, `store`)
);
--> statement-breakpoint
CREATE TABLE `extension_status_messages` (
	`version` text PRIMARY KEY NOT NULL,
	`channel_id` text NOT NULL,
	`message_id` text NOT NULL
);
