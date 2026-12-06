CREATE TABLE `roles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`role` varchar(255) NOT NULL,
	CONSTRAINT `roles_id` PRIMARY KEY(`id`),
	CONSTRAINT `roles_role_unique` UNIQUE(`role`)
);
--> statement-breakpoint
CREATE TABLE `teachers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	CONSTRAINT `teachers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subjects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject` varchar(50) NOT NULL,
	CONSTRAINT `subjects_id` PRIMARY KEY(`id`),
	CONSTRAINT `subjects_subject_unique` UNIQUE(`subject`)
);
--> statement-breakpoint
CREATE TABLE `classrooms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`capacity` smallint unsigned NOT NULL,
	CONSTRAINT `classrooms_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lessons` (
	`id` int AUTO_INCREMENT NOT NULL,
	`start` datetime NOT NULL,
	`end` datetime NOT NULL,
	`capacity` smallint unsigned NOT NULL,
	`participants` smallint unsigned NOT NULL,
	`classroom_id` int NOT NULL,
	`teacher_id` int NOT NULL,
	`subject_id` int NOT NULL,
	CONSTRAINT `lessons_id` PRIMARY KEY(`id`),
	CONSTRAINT `chk_lessons_start_before_end` CHECK(`lessons`.`start` < `lessons`.`end`)
);
--> statement-breakpoint
CREATE TABLE `lesson_application` (
	`user_id` int NOT NULL,
	`lesson_id` int NOT NULL,
	CONSTRAINT `lesson_application_user_id_lesson_id_pk` PRIMARY KEY(`user_id`,`lesson_id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `name` varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `password` varchar(60) NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `role_id` int NOT NULL;--> statement-breakpoint
ALTER TABLE `lessons` ADD CONSTRAINT `lessons_classroom_id_classrooms_id_fk` FOREIGN KEY (`classroom_id`) REFERENCES `classrooms`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `lessons` ADD CONSTRAINT `lessons_teacher_id_teachers_id_fk` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `lessons` ADD CONSTRAINT `lessons_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `lesson_application` ADD CONSTRAINT `lesson_application_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `lesson_application` ADD CONSTRAINT `lesson_application_lesson_id_lessons_id_fk` FOREIGN KEY (`lesson_id`) REFERENCES `lessons`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_role_id_roles_id_fk` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE restrict ON UPDATE cascade;