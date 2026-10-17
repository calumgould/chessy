CREATE TABLE `game_metadata` (
	`board_id` text PRIMARY KEY NOT NULL,
	`imported_at` integer NOT NULL,
	`headers_json` text NOT NULL,
	FOREIGN KEY (`board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `game_reviews` (
	`board_id` text PRIMARY KEY NOT NULL,
	`review_json` text NOT NULL,
	FOREIGN KEY (`board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE cascade
);
