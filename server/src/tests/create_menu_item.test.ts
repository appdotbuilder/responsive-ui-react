import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { menuItemsTable } from '../db/schema';
import { type CreateMenuItemInput } from '../schema';
import { createMenuItem } from '../handlers/create_menu_item';
import { eq } from 'drizzle-orm';

// Simple test input with all required fields
const testInput: CreateMenuItemInput = {
  label: 'Test Menu Item',
  url: '/test-url',
  icon: 'test-icon',
  order: 1,
  parent_id: null,
  is_active: true
};

describe('createMenuItem', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a menu item', async () => {
    const result = await createMenuItem(testInput);

    // Basic field validation
    expect(result.label).toEqual('Test Menu Item');
    expect(result.url).toEqual('/test-url');
    expect(result.icon).toEqual('test-icon');
    expect(result.order).toEqual(1);
    expect(result.parent_id).toBeNull();
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save menu item to database', async () => {
    const result = await createMenuItem(testInput);

    // Query using proper drizzle syntax
    const menuItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, result.id))
      .execute();

    expect(menuItems).toHaveLength(1);
    expect(menuItems[0].label).toEqual('Test Menu Item');
    expect(menuItems[0].url).toEqual('/test-url');
    expect(menuItems[0].icon).toEqual('test-icon');
    expect(menuItems[0].order).toEqual(1);
    expect(menuItems[0].parent_id).toBeNull();
    expect(menuItems[0].is_active).toEqual(true);
    expect(menuItems[0].created_at).toBeInstanceOf(Date);
  });

  it('should apply default values correctly', async () => {
    const minimalInput: CreateMenuItemInput = {
      label: 'Minimal Item',
      url: '/minimal',
      icon: null,
      order: 0, // default value
      parent_id: null,
      is_active: true // default value
    };

    const result = await createMenuItem(minimalInput);

    expect(result.label).toEqual('Minimal Item');
    expect(result.url).toEqual('/minimal');
    expect(result.icon).toBeNull();
    expect(result.order).toEqual(0);
    expect(result.parent_id).toBeNull();
    expect(result.is_active).toEqual(true);
  });

  it('should create menu item with parent_id when parent exists', async () => {
    // First create a parent menu item
    const parentInput: CreateMenuItemInput = {
      label: 'Parent Menu',
      url: '/parent',
      icon: 'parent-icon',
      order: 0,
      parent_id: null,
      is_active: true
    };

    const parentResult = await createMenuItem(parentInput);

    // Then create a child menu item
    const childInput: CreateMenuItemInput = {
      label: 'Child Menu',
      url: '/parent/child',
      icon: 'child-icon',
      order: 1,
      parent_id: parentResult.id,
      is_active: true
    };

    const childResult = await createMenuItem(childInput);

    expect(childResult.parent_id).toEqual(parentResult.id);
    expect(childResult.label).toEqual('Child Menu');
    expect(childResult.url).toEqual('/parent/child');
  });

  it('should throw error when parent_id references non-existent menu item', async () => {
    const invalidInput: CreateMenuItemInput = {
      label: 'Invalid Child',
      url: '/invalid',
      icon: null,
      order: 0,
      parent_id: 999, // Non-existent ID
      is_active: true
    };

    await expect(createMenuItem(invalidInput)).rejects.toThrow(/Parent menu item with ID 999 not found/i);
  });

  it('should handle null icon correctly', async () => {
    const inputWithNullIcon: CreateMenuItemInput = {
      label: 'No Icon Menu',
      url: '/no-icon',
      icon: null,
      order: 2,
      parent_id: null,
      is_active: true
    };

    const result = await createMenuItem(inputWithNullIcon);

    expect(result.icon).toBeNull();
    
    // Verify in database
    const menuItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, result.id))
      .execute();

    expect(menuItems[0].icon).toBeNull();
  });

  it('should create inactive menu item when is_active is false', async () => {
    const inactiveInput: CreateMenuItemInput = {
      label: 'Inactive Menu',
      url: '/inactive',
      icon: 'inactive-icon',
      order: 0,
      parent_id: null,
      is_active: false
    };

    const result = await createMenuItem(inactiveInput);

    expect(result.is_active).toEqual(false);

    // Verify in database
    const menuItems = await db.select()
      .from(menuItemsTable)
      .where(eq(menuItemsTable.id, result.id))
      .execute();

    expect(menuItems[0].is_active).toEqual(false);
  });

  it('should handle various order values correctly', async () => {
    const orders = [0, 5, 100, -1];
    
    for (const order of orders) {
      const orderInput: CreateMenuItemInput = {
        label: `Menu Order ${order}`,
        url: `/order-${order}`,
        icon: null,
        order: order,
        parent_id: null,
        is_active: true
      };

      const result = await createMenuItem(orderInput);
      expect(result.order).toEqual(order);
    }
  });
});