CREATE TABLE `generationQueue` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tileId` int NOT NULL,
	`status` enum('PENDING','PROCESSING','COMPLETED','FAILED') NOT NULL DEFAULT 'PENDING',
	`errorMessage` text,
	`retryCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`startedAt` timestamp,
	`completedAt` timestamp,
	CONSTRAINT `generationQueue_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`z` int NOT NULL,
	`x` int NOT NULL,
	`y` int NOT NULL,
	`status` enum('EMPTY','PENDING','READY') NOT NULL DEFAULT 'EMPTY',
	`prompt` text,
	`stylePreset` varchar(64),
	`imagePath` varchar(512),
	`seed` varchar(64),
	`contentHash` varchar(64),
	`contentVersion` int NOT NULL DEFAULT 1,
	`userId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `tiles_z_x_y_unique` UNIQUE(`z`,`x`,`y`)
);
