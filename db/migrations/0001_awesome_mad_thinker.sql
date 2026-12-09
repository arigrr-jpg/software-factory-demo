CREATE TABLE `savings_goals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_id` integer NOT NULL,
	`name` text NOT NULL,
	`target_cents` integer NOT NULL,
	`opening_cents` integer NOT NULL,
	`start_date` text NOT NULL,
	`deadline` text,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `savings_goals_account_id_name_unique` ON `savings_goals` (`account_id`,`name`);--> statement-breakpoint
ALTER TABLE `transactions` ADD `savings_goal_id` integer REFERENCES savings_goals(id);