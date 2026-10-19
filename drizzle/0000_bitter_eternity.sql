CREATE TABLE `boards` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`white_player` text,
	`black_player` text,
	`resigned_side` text,
	`cursor` integer DEFAULT 0 NOT NULL,
	`orientation` text DEFAULT 'white' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`current_fen` text NOT NULL,
	`last_move_san` text,
	CONSTRAINT "boards_name" CHECK(length(trim("boards"."name")) > 0),
	CONSTRAINT "boards_cursor" CHECK("boards"."cursor" >= 0),
	CONSTRAINT "boards_orientation" CHECK("boards"."orientation" in ('white', 'black')),
	CONSTRAINT "boards_timestamps" CHECK("boards"."updated_at" >= "boards"."created_at")
);
--> statement-breakpoint
CREATE INDEX `boards_creation_order` ON `boards` (`created_at`,`id`);--> statement-breakpoint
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
--> statement-breakpoint
CREATE TABLE `moves` (
	`board_id` text NOT NULL,
	`ply` integer NOT NULL,
	`uci` text NOT NULL,
	PRIMARY KEY(`board_id`, `ply`),
	FOREIGN KEY (`board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "moves_ply" CHECK("moves"."ply" > 0)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY DEFAULT 1 NOT NULL,
	`active_board_id` text,
	`analysis_profile` text DEFAULT 'standard' NOT NULL,
	`autoplay_interval_ms` integer DEFAULT 500 NOT NULL,
	`move_sounds` integer DEFAULT true NOT NULL,
	`move_haptics` integer DEFAULT true NOT NULL,
	`show_suggestion_arrow` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`active_board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "settings_singleton" CHECK("settings"."id" = 1),
	CONSTRAINT "settings_profile" CHECK("settings"."analysis_profile" in ('quick', 'standard', 'deep')),
	CONSTRAINT "settings_autoplay_interval" CHECK("settings"."autoplay_interval_ms" between 250 and 2000 and "settings"."autoplay_interval_ms" % 250 = 0),
	CONSTRAINT "settings_sounds" CHECK("settings"."move_sounds" in (0, 1)),
	CONSTRAINT "settings_haptics" CHECK("settings"."move_haptics" in (0, 1)),
	CONSTRAINT "settings_arrow" CHECK("settings"."show_suggestion_arrow" in (0, 1))
);
--> statement-breakpoint
INSERT INTO `settings` (`id`) VALUES (1);
