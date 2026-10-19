ALTER TABLE `settings` ADD `move_sounds` integer DEFAULT true NOT NULL CONSTRAINT `settings_sounds` CHECK (`move_sounds` in (0, 1));--> statement-breakpoint
ALTER TABLE `settings` ADD `move_haptics` integer DEFAULT true NOT NULL CONSTRAINT `settings_haptics` CHECK (`move_haptics` in (0, 1));
