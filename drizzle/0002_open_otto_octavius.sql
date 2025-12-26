ALTER TABLE `file_attachments` ADD `uploadType` enum('requester','staff') DEFAULT 'requester' NOT NULL;--> statement-breakpoint
ALTER TABLE `file_attachments` ADD `description` varchar(500);