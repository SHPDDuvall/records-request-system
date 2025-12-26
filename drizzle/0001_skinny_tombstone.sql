CREATE TABLE `file_attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`requestId` int NOT NULL,
	`fileName` varchar(255) NOT NULL,
	`fileKey` varchar(512) NOT NULL,
	`fileUrl` varchar(1024) NOT NULL,
	`fileType` varchar(100) NOT NULL,
	`fileSize` int NOT NULL,
	`uploadedBy` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `file_attachments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `police_report_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`requestNumber` varchar(32) NOT NULL,
	`fullName` varchar(255) NOT NULL,
	`dateOfBirth` varchar(10) NOT NULL,
	`email` varchar(320) NOT NULL,
	`phone` varchar(20) NOT NULL,
	`streetAddress` varchar(255) NOT NULL,
	`city` varchar(100) NOT NULL,
	`state` varchar(2) NOT NULL,
	`zipCode` varchar(10) NOT NULL,
	`relationship` varchar(50) NOT NULL,
	`relationshipOther` varchar(255),
	`reportNumber` varchar(50),
	`incidentDate` varchar(10) NOT NULL,
	`incidentStreet` varchar(255),
	`incidentCity` varchar(100) NOT NULL,
	`incidentState` varchar(2) NOT NULL,
	`incidentZip` varchar(10),
	`caseType` varchar(50) NOT NULL,
	`caseDescription` text,
	`deliveryMethod` enum('pickup','mail','email') NOT NULL,
	`expedited` boolean NOT NULL DEFAULT false,
	`numberOfCopies` int NOT NULL DEFAULT 1,
	`status` enum('pending','processing','ready','completed','denied') NOT NULL DEFAULT 'pending',
	`statusNotes` text,
	`estimatedReadyDate` varchar(10),
	`assignedStaffId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `police_report_requests_id` PRIMARY KEY(`id`),
	CONSTRAINT `police_report_requests_requestNumber_unique` UNIQUE(`requestNumber`)
);
--> statement-breakpoint
CREATE TABLE `request_notes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`requestId` int NOT NULL,
	`staffId` int NOT NULL,
	`staffName` varchar(255) NOT NULL,
	`note` text NOT NULL,
	`isInternal` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `request_notes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `video_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`requestId` int NOT NULL,
	`videoType` enum('dashcam','bodycam','surveillance','interview','other') NOT NULL,
	`videoTypeOther` varchar(255),
	`videoDescription` text,
	`videoDateStart` varchar(10),
	`videoDateEnd` varchar(10),
	`videoTimeStart` varchar(8),
	`videoTimeEnd` varchar(8),
	`vehicleNumber` varchar(50),
	`officerName` varchar(255),
	`officerBadgeNumber` varchar(50),
	`status` enum('pending','processing','ready','completed','denied','not_found') NOT NULL DEFAULT 'pending',
	`statusNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `video_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('user','admin','staff') NOT NULL DEFAULT 'user';