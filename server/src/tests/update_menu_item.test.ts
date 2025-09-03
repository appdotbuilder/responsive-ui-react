import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { menuItemsTable } from '../db/schema';
import { type UpdateMenuItemInput } from '../schema';
import { updateMenuItem } from '../handlers/update_menu_item';
import { eq } from 'drizzle-orm';

describe('updateMenuItem', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a menu item successfully', async () => {
    // Create a test menu item
    const createdItem = await db.insert(menuItemsTable)
      .values({
        label: 'Original Label',
        url: '/original',
        icon: 'original-icon',
        order: 1,
        parent_id: null,
        is_active: true
      })
      .returning()
      .execute();

    const testInput: UpdateMenuItemInput = {
      id: createdItem[0].id,
      label: 'Updated Label',
      url: '/updated',
      icon: 'updated-icon',
      order: 2,
      is_active: false
    };

    const result = await updateMenuItem(testInput);

    // Verify updated fields
    expect(result.id).toEqual(createdItem[0].id);
    expect(result.label).toEqual('Updated Label');
    expect(result.url).toEqual('/updated');
    expect(result.icon).toEqual('updated-icon');
    expect(result.order).toEqual(2);
    expect(result.is_active).toEqual(false);
    expect(result.parent_id).toBeNull();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update only provided fields', async () => {
    // Create a test menu item
    const createdItem = await db.insert(menuItemsTable)
      .values({
        label: 'Original Label',
        url: '/original',
        icon: 'original-icon',
        order: 1,
        parent_id: null,
        is_active: true
      })
      .returning()
      .execute();

    const testInput: UpdateMenuItemInput = {
      id: createdItem[0].id,
      label: 'Updated Label'
      // Only updating label
    };

    const result = await updateMenuItem(testInput);

    // Verify only label was updated
    expect(result.label).toEqual('Updated Label');
    expect(result.url).toEqual('/original');
    expect(result.icon).toEqual('original-icon');
    expect(result.order).toEqual(1);
    expect(result.is_active).toEqual(true);
    expect(result.parent_id).toBeNull();
  });

  it('should save changes to database', async () => {
    // Create a test menu item
    const createdItem = await db.insert(menuItemsTable)
      .values({
        label: 'Original Label',
        url: '/original',
        icon: 'original-icon',
        order: 1,
        parent_id: null,
        is_active: true
      })
      .returning()
      .execute();

    const testInput: UpdateMenuItemInput = {
      id: createdItem[0].id,
      label: 'Updated Label',
      url: '/updated'
    };

    await updateMenuItem(testInput);

    // Query database to verify changes were persisted
    const savedItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, createdItem[0].id))
      .execute();

    expect(savedItems).toHaveLength(1);
    expect(savedItems[0].label).toEqual('Updated Label');
    expect(savedItems[0].url).toEqual('/updated');
    expect(savedItems[0].icon).toEqual('original-icon'); // Unchanged
  });

  it('should update parent_id successfully', async () => {
    // Create parent menu item
    const parentItem = await db.insert(menuItemsTable)
      .values({
        label: 'Parent Item',
        url: '/parent',
        icon: null,
        order: 1,
        parent_id: null,
        is_active: true
      })
      .returning()
      .execute();

    // Create child menu item
    const childItem = await db.insert(menuItemsTable)
      .values({
        label: 'Child Item',
        url: '/child',
        icon: null,
        order: 2,
        parent_id: null,
        is_active: true
      })
      .returning()
      .execute();

    const testInput: UpdateMenuItemInput = {
      id: childItem[0].id,
      parent_id: parentItem[0].id
    };

    const result = await updateMenuItem(testInput);

    expect(result.parent_id).toEqual(parentItem[0].id);
    expect(result.label).toEqual('Child Item'); // Unchanged
  });

  it('should set parent_id to null', async () => {
    // Create parent menu item
    const parentItem = await db.insert(menuItemsTable)
      .values({
        label: 'Parent Item',
        url: '/parent',
        icon: null,
        order: 1,
        parent_id: null,
        is_active: true
      })
      .returning()
      .execute();

    // Create child menu item with parent
    const childItem = await db.insert(menuItemsTable)
      .values({
        label: 'Child Item',
        url: '/child',
        icon: null,
        order: 2,
        parent_id: parentItem[0].id,
        is_active: true
      })
      .returning()
      .execute();

    const testInput: UpdateMenuItemInput = {
      id: childItem[0].id,
      parent_id: null
    };

    const result = await updateMenuItem(testInput);

    expect(result.parent_id).toBeNull();
  });

  it('should throw error when menu item does not exist', async () => {
    const testInput: UpdateMenuItemInput = {
      id: 999999, // Non-existent ID
      label: 'Updated Label'
    };

    await expect(updateMenuItem(testInput)).rejects.toThrow(/Menu item with id 999999 not found/i);
  });

  it('should throw error when parent menu item does not exist', async () => {
    // Create a test menu item
    const createdItem = await db.insert(menuItemsTable)
      .values({
        label: 'Test Item',
        url: '/test',
        icon: null,
        order: 1,
        parent_id: null,
        is_active: true
      })
      .returning()
      .execute();

    const testInput: UpdateMenuItemInput = {
      id: createdItem[0].id,
      parent_id: 999999 // Non-existent parent ID
    };

    await expect(updateMenuItem(testInput)).rejects.toThrow(/Parent menu item with id 999999 not found/i);
  });

  it('should throw error when trying to set self as parent', async () => {
    // Create a test menu item
    const createdItem = await db.insert(menuItemsTable)
      .values({
        label: 'Test Item',
        url: '/test',
        icon: null,
        order: 1,
        parent_id: null,
        is_active: true
      })
      .returning()
      .execute();

    const testInput: UpdateMenuItemInput = {
      id: createdItem[0].id,
      parent_id: createdItem[0].id // Self as parent
    };

    await expect(updateMenuItem(testInput)).rejects.toThrow(/Menu item cannot be its own parent/i);
  });

  it('should throw error when circular parent relationship is detected', async () => {
    // Create parent menu item
    const parentItem = await db.insert(menuItemsTable)
      .values({
        label: 'Parent Item',
        url: '/parent',
        icon: null,
        order: 1,
        parent_id: null,
        is_active: true
      })
      .returning()
      .execute();

    // Create child menu item
    const childItem = await db.insert(menuItemsTable)
      .values({
        label: 'Child Item',
        url: '/child',
        icon: null,
        order: 2,
        parent_id: parentItem[0].id,
        is_active: true
      })
      .returning()
      .execute();

    // Try to make parent's parent the child (circular reference)
    const testInput: UpdateMenuItemInput = {
      id: parentItem[0].id,
      parent_id: childItem[0].id
    };

    await expect(updateMenuItem(testInput)).rejects.toThrow(/Circular parent relationship detected/i);
  });

  it('should handle nullable icon field correctly', async () => {
    // Create a menu item with icon
    const createdItem = await db.insert(menuItemsTable)
      .values({
        label: 'Test Item',
        url: '/test',
        icon: 'test-icon',
        order: 1,
        parent_id: null,
        is_active: true
      })
      .returning()
      .execute();

    const testInput: UpdateMenuItemInput = {
      id: createdItem[0].id,
      icon: null // Set icon to null
    };

    const result = await updateMenuItem(testInput);

    expect(result.icon).toBeNull();
  });
});