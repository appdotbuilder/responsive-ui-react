import { serial, text, pgTable, timestamp, boolean, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table for authentication and profile management
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  username: text('username').notNull().unique(),
  first_name: text('first_name'), // Nullable by default
  last_name: text('last_name'), // Nullable by default
  avatar_url: text('avatar_url'), // Nullable by default
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Pages table for dynamic content management
export const pagesTable = pgTable('pages', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  content: text('content'), // Nullable by default
  meta_description: text('meta_description'), // Nullable by default
  is_published: boolean('is_published').notNull().default(false),
  author_id: integer('author_id').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Menu items table for navigation structure
export const menuItemsTable = pgTable('menu_items', {
  id: serial('id').primaryKey(),
  label: text('label').notNull(),
  url: text('url').notNull(),
  icon: text('icon'), // Nullable by default
  order: integer('order').notNull().default(0),
  parent_id: integer('parent_id'), // Nullable by default for top-level items
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Settings table for application configuration
export const settingsTable = pgTable('settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  description: text('description'), // Nullable by default
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Define relations between tables
export const usersRelations = relations(usersTable, ({ many }) => ({
  pages: many(pagesTable)
}));

export const pagesRelations = relations(pagesTable, ({ one }) => ({
  author: one(usersTable, {
    fields: [pagesTable.author_id],
    references: [usersTable.id]
  })
}));

export const menuItemsRelations = relations(menuItemsTable, ({ one, many }) => ({
  parent: one(menuItemsTable, {
    fields: [menuItemsTable.parent_id],
    references: [menuItemsTable.id]
  }),
  children: many(menuItemsTable)
}));

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;

export type Page = typeof pagesTable.$inferSelect;
export type NewPage = typeof pagesTable.$inferInsert;

export type MenuItem = typeof menuItemsTable.$inferSelect;
export type NewMenuItem = typeof menuItemsTable.$inferInsert;

export type Setting = typeof settingsTable.$inferSelect;
export type NewSetting = typeof settingsTable.$inferInsert;

// Export all tables and relations for proper query building
export const tables = {
  users: usersTable,
  pages: pagesTable,
  menuItems: menuItemsTable,
  settings: settingsTable
};