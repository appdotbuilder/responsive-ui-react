import { z } from 'zod';

// User schema for authentication and profile management
export const userSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  username: z.string(),
  first_name: z.string().nullable(),
  last_name: z.string().nullable(),
  avatar_url: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

// Input schema for creating users
export const createUserInputSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3),
  first_name: z.string().nullable(),
  last_name: z.string().nullable(),
  avatar_url: z.string().url().nullable()
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

// Input schema for updating users
export const updateUserInputSchema = z.object({
  id: z.number(),
  email: z.string().email().optional(),
  username: z.string().min(3).optional(),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  avatar_url: z.string().url().nullable().optional(),
  is_active: z.boolean().optional()
});

export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;

// Content/Page schema for dynamic content management
export const pageSchema = z.object({
  id: z.number(),
  slug: z.string(),
  title: z.string(),
  content: z.string().nullable(),
  meta_description: z.string().nullable(),
  is_published: z.boolean(),
  author_id: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Page = z.infer<typeof pageSchema>;

// Input schema for creating pages
export const createPageInputSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  content: z.string().nullable(),
  meta_description: z.string().nullable(),
  is_published: z.boolean().default(false),
  author_id: z.number()
});

export type CreatePageInput = z.infer<typeof createPageInputSchema>;

// Input schema for updating pages
export const updatePageInputSchema = z.object({
  id: z.number(),
  slug: z.string().min(1).optional(),
  title: z.string().min(1).optional(),
  content: z.string().nullable().optional(),
  meta_description: z.string().nullable().optional(),
  is_published: z.boolean().optional()
});

export type UpdatePageInput = z.infer<typeof updatePageInputSchema>;

// Navigation menu item schema
export const menuItemSchema = z.object({
  id: z.number(),
  label: z.string(),
  url: z.string(),
  icon: z.string().nullable(),
  order: z.number().int(),
  parent_id: z.number().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date()
});

export type MenuItem = z.infer<typeof menuItemSchema>;

// Input schema for creating menu items
export const createMenuItemInputSchema = z.object({
  label: z.string().min(1),
  url: z.string().min(1),
  icon: z.string().nullable(),
  order: z.number().int().default(0),
  parent_id: z.number().nullable(),
  is_active: z.boolean().default(true)
});

export type CreateMenuItemInput = z.infer<typeof createMenuItemInputSchema>;

// Input schema for updating menu items
export const updateMenuItemInputSchema = z.object({
  id: z.number(),
  label: z.string().min(1).optional(),
  url: z.string().min(1).optional(),
  icon: z.string().nullable().optional(),
  order: z.number().int().optional(),
  parent_id: z.number().nullable().optional(),
  is_active: z.boolean().optional()
});

export type UpdateMenuItemInput = z.infer<typeof updateMenuItemInputSchema>;

// Settings schema for application configuration
export const settingSchema = z.object({
  id: z.number(),
  key: z.string(),
  value: z.string(),
  description: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Setting = z.infer<typeof settingSchema>;

// Input schema for creating/updating settings
export const upsertSettingInputSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
  description: z.string().nullable()
});

export type UpsertSettingInput = z.infer<typeof upsertSettingInputSchema>;