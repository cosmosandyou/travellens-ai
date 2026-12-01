CREATE TABLE `shared_trips` (
	`shareId` varchar(64) NOT NULL,
	`title` varchar(180) NOT NULL,
	`tripJson` text NOT NULL,
	`destinationsJson` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastCheckedAt` timestamp,
	CONSTRAINT `shared_trips_shareId` PRIMARY KEY(`shareId`)
);
--> statement-breakpoint
CREATE TABLE `trip_checks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shareId` varchar(64) NOT NULL,
	`checkedAt` timestamp NOT NULL DEFAULT (now()),
	`weatherJson` text NOT NULL,
	`messagesJson` text NOT NULL,
	`affectedIdsJson` text NOT NULL,
	CONSTRAINT `trip_checks_id` PRIMARY KEY(`id`)
);
