import { db } from '../db';
import { menuItemsTable } from '../db/schema';
import { type UpdateMenuItemInput, type MenuItem } from '../schema';
import { eq } from 'drizzle-orm';

export const updateMenuItem = async (input: UpdateMenuItemInput): Promise<MenuItem> => {
  try {
    // First, verify the menu item exists
    const existingMenuItem = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, input.id))
      .execute();

    if (existingMenuItem.length === 0) {
      throw new Error(`Menu item with id ${input.id} not found`);
    }

    // If parent_id is being set, validate it exists and prevent circular references
    if (input.parent_id !== undefined) {
      if (input.parent_id !== null) {
        // Check if parent exists
        const parentMenuItem = await db.select()
          .from(menuItemsTable)
          .where(eq(menuItemsTable.id, input.parent_id))
          .execute();

        if (parentMenuItem.length === 0) {
          throw new Error(`Parent menu item with id ${input.parent_id} not found`);
        }

        // Prevent setting parent to self
        if (input.parent_id === input.id) {
          throw new Error('Menu item cannot be its own parent');
        }

        // Check for circular reference - if the intended parent has this item as its parent
        const parentOfParent = parentMenuItem[0];
        if (parentOfParent.parent_id === input.id) {
          throw new Error('Circular parent relationship detected');
        }
      }
    }

    // Build update object with only provided fields
    const updateData: Partial<typeof menuItemsTable.$inferInsert> = {};
    
    if (input.label !== undefined) updateData.label = input.label;
    if (input.url !== undefined) updateData.url = input.url;
    if (input.icon !== undefined) updateData.icon = input.icon;
    if (input.order !== undefined) updateData.order = input.order;
    if (input.parent_id !== undefined) updateData.parent_id = input.parent_id;
    if (input.is_active !== undefined) updateData.is_active = input.is_active;

    // Update the menu item
    const result = await db.update(menuItemsTable)
      .set(updateData)
      .where(eq(menuItemsTable.id, input.id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Menu item update failed:', error);
    throw error;
  }
};