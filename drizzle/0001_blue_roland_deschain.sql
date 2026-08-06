CREATE INDEX `idx_variants_item_id` ON `item_variants` (`item_id`);--> statement-breakpoint
CREATE INDEX `idx_requests_status_created` ON `purchase_requests` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_requests_vessel_created` ON `purchase_requests` (`vessel_name`,`created_at`);