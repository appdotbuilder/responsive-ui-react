import { db } from '../db';
import { menuItemsTable } from '../db/schema';
import { type CreateMenuItemInput, type MenuItem } from '../schema';
import { eq } from 'drizzle-orm';

export const createMenuItem = async (input: CreateMenuItemInput): Promise<MenuItem> => {
  try {
    // Validate parent item exists if parent_id is provided
    if (input.parent_id) {
      const parentExists = await db.select()
        .from(menuItemsTable)
        .where(eq(menuItemsTable.id, input.parent_id))
        .execute();
      
      if (parentExists.length === 0) {
        throw new Error(`Parent menu item with ID ${input.parent_id} not found`);
      }
    }

    // Insert menu item record
    const result = await db.insert(menuItemsTable)
      .values({
        label: input.label,
        url: input.url,
        icon: input.icon,
        order: input.order,
        parent_id: input.parent_id,
        is_active: input.is_active
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Menu item creation failed:', error);
    throw error;
  }
};