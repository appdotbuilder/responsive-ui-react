import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { menuItemsTable } from '../db/schema';
import { type CreateMenuItemInput } from '../schema';
import { getMenuItems, getActiveMenuItems, getTopLevelMenuItems } from '../handlers/get_menu_items';

// Test data for menu items
const testMenuItems: CreateMenuItemInput[] = [
  {
    label: 'Home',
    url: '/',
    icon: 'home',
    order: 1,
    parent_id: null,
    is_active: true
  },
  {
    label: 'About',
    url: '/about',
    icon: 'info',
    order: 2,
    parent_id: null,
    is_active: true
  },
  {
    label: 'Services',
    url: '/services',
    icon: 'services',
    order: 3,
    parent_id: null,
    is_active: true
  },
  {
    label: 'Web Design',
    url: '/services/web-design',
    icon: null,
    order: 4,
    parent_id: null, // Will be updated after parent is created
    is_active: true
  },
  {
    label: 'Development',
    url: '/services/development',
    icon: null,
    order: 5,
    parent_id: null, // Will be updated after parent is created
    is_active: false
  },
  {
    label: 'Contact',
    url: '/contact',
    icon: 'phone',
    order: 6,
    parent_id: null,
    is_active: false
  }
];

describe('getMenuItems', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no menu items exist', async () => {
    const result = await getMenuItems();
    expect(result).toEqual([]);
  });

  it('should return all menu items ordered by order field', async () => {
    // Insert test menu items
    const insertedItems = await db.insert(menuItemsTable)
      .values(testMenuItems)
      .returning()
      .execute();

    const result = await getMenuItems();

    expect(result).toHaveLength(6);
    expect(result[0].label).toBe('Home'); // order: 1
    expect(result[1].label).toBe('About'); // order: 2
    expect(result[2].label).toBe('Services'); // order: 3
    expect(result[3].label).toBe('Web Design'); // order: 4
    expect(result[4].label).toBe('Development'); // order: 5
    expect(result[5].label).toBe('Contact'); // order: 6

    // Verify all fields are present
    result.forEach(item => {
      expect(item.id).toBeDefined();
      expect(item.label).toBeDefined();
      expect(item.url).toBeDefined();
      expect(typeof item.order).toBe('number');
      expect(typeof item.is_active).toBe('boolean');
      expect(item.created_at).toBeInstanceOf(Date);
    });
  });

  it('should include both active and inactive items', async () => {
    await db.insert(menuItemsTable)
      .values(testMenuItems)
      .returning()
      .execute();

    const result = await getMenuItems();
    
    const activeItems = result.filter(item => item.is_active);
    const inactiveItems = result.filter(item => !item.is_active);

    expect(activeItems).toHaveLength(4);
    expect(inactiveItems).toHaveLength(2);
  });
});

describe('getActiveMenuItems', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no active menu items exist', async () => {
    // Create inactive items only
    await db.insert(menuItemsTable)
      .values([{
        label: 'Inactive Item',
        url: '/inactive',
        icon: null,
        order: 1,
        parent_id: null,
        is_active: false
      }])
      .execute();

    const result = await getActiveMenuItems();
    expect(result).toEqual([]);
  });

  it('should return only active menu items ordered by order field', async () => {
    await db.insert(menuItemsTable)
      .values(testMenuItems)
      .returning()
      .execute();

    const result = await getActiveMenuItems();

    expect(result).toHaveLength(4);
    
    // Verify all returned items are active
    result.forEach(item => {
      expect(item.is_active).toBe(true);
    });

    // Verify ordering
    expect(result[0].label).toBe('Home'); // order: 1
    expect(result[1].label).toBe('About'); // order: 2
    expect(result[2].label).toBe('Services'); // order: 3
    expect(result[3].label).toBe('Web Design'); // order: 4

    // Verify inactive items are not included
    const labels = result.map(item => item.label);
    expect(labels).not.toContain('Development'); // is_active: false
    expect(labels).not.toContain('Contact'); // is_active: false
  });

  it('should handle mixed active/inactive items correctly', async () => {
    const mixedItems = [
      {
        label: 'Active First',
        url: '/active-1',
        icon: null,
        order: 1,
        parent_id: null,
        is_active: true
      },
      {
        label: 'Inactive Middle',
        url: '/inactive',
        icon: null,
        order: 2,
        parent_id: null,
        is_active: false
      },
      {
        label: 'Active Last',
        url: '/active-2',
        icon: null,
        order: 3,
        parent_id: null,
        is_active: true
      }
    ];

    await db.insert(menuItemsTable)
      .values(mixedItems)
      .execute();

    const result = await getActiveMenuItems();

    expect(result).toHaveLength(2);
    expect(result[0].label).toBe('Active First');
    expect(result[1].label).toBe('Active Last');
    expect(result.every(item => item.is_active)).toBe(true);
  });
});

describe('getTopLevelMenuItems', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no top-level menu items exist', async () => {
    const result = await getTopLevelMenuItems();
    expect(result).toEqual([]);
  });

  it('should return only menu items with null parent_id', async () => {
    // First insert parent items
    const parentItems = await db.insert(menuItemsTable)
      .values([
        testMenuItems[0], // Home - top level
        testMenuItems[1], // About - top level
        testMenuItems[2]  // Services - top level
      ])
      .returning()
      .execute();

    // Then insert child items with parent_id references
    await db.insert(menuItemsTable)
      .values([
        {
          ...testMenuItems[3], // Web Design
          parent_id: parentItems[2].id // Services as parent
        },
        {
          ...testMenuItems[4], // Development
          parent_id: parentItems[2].id // Services as parent
        }
      ])
      .execute();

    const result = await getTopLevelMenuItems();

    expect(result).toHaveLength(3);
    
    // Verify all returned items have null parent_id
    result.forEach(item => {
      expect(item.parent_id).toBeNull();
    });

    // Verify correct ordering
    expect(result[0].label).toBe('Home');
    expect(result[1].label).toBe('About');
    expect(result[2].label).toBe('Services');

    // Verify child items are not included
    const labels = result.map(item => item.label);
    expect(labels).not.toContain('Web Design');
    expect(labels).not.toContain('Development');
  });

  it('should include both active and inactive top-level items', async () => {
    const mixedTopLevelItems = [
      {
        label: 'Active Top Level',
        url: '/active-top',
        icon: null,
        order: 1,
        parent_id: null,
        is_active: true
      },
      {
        label: 'Inactive Top Level',
        url: '/inactive-top',
        icon: null,
        order: 2,
        parent_id: null,
        is_active: false
      }
    ];

    // Create a parent for child items
    const parentItem = await db.insert(menuItemsTable)
      .values(mixedTopLevelItems[0])
      .returning()
      .execute();

    // Add inactive top-level item and a child item
    await db.insert(menuItemsTable)
      .values([
        mixedTopLevelItems[1], // Inactive top-level
        {
          label: 'Child Item',
          url: '/child',
          icon: null,
          order: 1,
          parent_id: parentItem[0].id,
          is_active: true
        }
      ])
      .execute();

    const result = await getTopLevelMenuItems();

    expect(result).toHaveLength(2);
    
    // Check both active and inactive are included
    const activeTopLevel = result.filter(item => item.is_active);
    const inactiveTopLevel = result.filter(item => !item.is_active);
    
    expect(activeTopLevel).toHaveLength(1);
    expect(inactiveTopLevel).toHaveLength(1);

    // Verify all have null parent_id
    result.forEach(item => {
      expect(item.parent_id).toBeNull();
    });

    // Verify child item is not included
    const labels = result.map(item => item.label);
    expect(labels).not.toContain('Child Item');
  });

  it('should handle complex hierarchical structure correctly', async () => {
    // Create top-level items
    const topLevelItems = await db.insert(menuItemsTable)
      .values([
        {
          label: 'Top 1',
          url: '/top1',
          icon: null,
          order: 1,
          parent_id: null,
          is_active: true
        },
        {
          label: 'Top 2',
          url: '/top2',
          icon: null,
          order: 2,
          parent_id: null,
          is_active: true
        }
      ])
      .returning()
      .execute();

    // Create second-level items
    const secondLevelItems = await db.insert(menuItemsTable)
      .values([
        {
          label: 'Child 1',
          url: '/top1/child1',
          icon: null,
          order: 1,
          parent_id: topLevelItems[0].id,
          is_active: true
        },
        {
          label: 'Child 2',
          url: '/top1/child2',
          icon: null,
          order: 2,
          parent_id: topLevelItems[0].id,
          is_active: true
        }
      ])
      .returning()
      .execute();

    // Create third-level items (grandchildren)
    await db.insert(menuItemsTable)
      .values([
        {
          label: 'Grandchild',
          url: '/top1/child1/grandchild',
          icon: null,
          order: 1,
          parent_id: secondLevelItems[0].id,
          is_active: true
        }
      ])
      .execute();

    const result = await getTopLevelMenuItems();

    expect(result).toHaveLength(2);
    expect(result[0].label).toBe('Top 1');
    expect(result[1].label).toBe('Top 2');

    // Ensure only top-level items are returned
    result.forEach(item => {
      expect(item.parent_id).toBeNull();
    });

    // Verify children and grandchildren are not included
    const labels = result.map(item => item.label);
    expect(labels).not.toContain('Child 1');
    expect(labels).not.toContain('Child 2');
    expect(labels).not.toContain('Grandchild');
  });
});