import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { getUsers, getUserById, getUserByEmail } from '../handlers/get_users';

// Test users data
const testUsers = [
  {
    email: 'active.user1@example.com',
    username: 'activeuser1',
    first_name: 'Active',
    last_name: 'User1',
    avatar_url: 'https://example.com/avatar1.jpg',
    is_active: true
  },
  {
    email: 'active.user2@example.com',
    username: 'activeuser2',
    first_name: 'Active',
    last_name: 'User2',
    avatar_url: null,
    is_active: true
  },
  {
    email: 'inactive.user@example.com',
    username: 'inactiveuser',
    first_name: 'Inactive',
    last_name: 'User',
    avatar_url: null,
    is_active: false
  }
];

describe('User handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let createdUserIds: number[] = [];

  beforeEach(async () => {
    // Create test users
    const results = await db.insert(usersTable)
      .values(testUsers)
      .returning()
      .execute();
    
    createdUserIds = results.map(user => user.id);
  });

  describe('getUsers', () => {
    it('should return all users by default', async () => {
      const users = await getUsers();

      expect(users).toHaveLength(3);
      expect(users[0]).toMatchObject({
        email: 'active.user1@example.com',
        username: 'activeuser1',
        first_name: 'Active',
        last_name: 'User1',
        is_active: true
      });
      expect(users[0].id).toBeDefined();
      expect(users[0].created_at).toBeInstanceOf(Date);
      expect(users[0].updated_at).toBeInstanceOf(Date);
    });

    it('should filter by active status', async () => {
      const activeUsers = await getUsers({ is_active: true });
      const inactiveUsers = await getUsers({ is_active: false });

      expect(activeUsers).toHaveLength(2);
      expect(inactiveUsers).toHaveLength(1);

      // Verify all returned users match the filter
      activeUsers.forEach(user => {
        expect(user.is_active).toBe(true);
      });

      inactiveUsers.forEach(user => {
        expect(user.is_active).toBe(false);
      });
    });

    it('should handle pagination with limit', async () => {
      const firstPage = await getUsers({ limit: 2 });
      const secondPage = await getUsers({ limit: 2, offset: 2 });

      expect(firstPage).toHaveLength(2);
      expect(secondPage).toHaveLength(1);

      // Ensure no overlap between pages
      const firstPageIds = firstPage.map(u => u.id);
      const secondPageIds = secondPage.map(u => u.id);
      
      firstPageIds.forEach(id => {
        expect(secondPageIds).not.toContain(id);
      });
    });

    it('should handle pagination with offset', async () => {
      const allUsers = await getUsers();
      const offsetUsers = await getUsers({ offset: 1 });

      expect(offsetUsers).toHaveLength(2);
      expect(offsetUsers[0].id).toBe(allUsers[1].id);
      expect(offsetUsers[1].id).toBe(allUsers[2].id);
    });

    it('should combine filters and pagination', async () => {
      const result = await getUsers({ 
        is_active: true, 
        limit: 1,
        offset: 0
      });

      expect(result).toHaveLength(1);
      expect(result[0].is_active).toBe(true);
    });

    it('should return empty array when no users match filter', async () => {
      // Delete all users first
      await db.delete(usersTable).execute();
      
      const users = await getUsers({ is_active: true });
      expect(users).toHaveLength(0);
    });

    it('should apply default pagination when not specified', async () => {
      const users = await getUsers();
      
      // Should return all users (less than default limit of 50)
      expect(users).toHaveLength(3);
    });
  });

  describe('getUserById', () => {
    it('should return user when ID exists', async () => {
      const user = await getUserById(createdUserIds[0]);

      expect(user).not.toBeNull();
      expect(user!.id).toBe(createdUserIds[0]);
      expect(user!.email).toBe('active.user1@example.com');
      expect(user!.username).toBe('activeuser1');
      expect(user!.first_name).toBe('Active');
      expect(user!.last_name).toBe('User1');
      expect(user!.avatar_url).toBe('https://example.com/avatar1.jpg');
      expect(user!.is_active).toBe(true);
      expect(user!.created_at).toBeInstanceOf(Date);
      expect(user!.updated_at).toBeInstanceOf(Date);
    });

    it('should return null when ID does not exist', async () => {
      const nonExistentId = 99999;
      const user = await getUserById(nonExistentId);

      expect(user).toBeNull();
    });

    it('should return correct user for different IDs', async () => {
      const user1 = await getUserById(createdUserIds[0]);
      const user2 = await getUserById(createdUserIds[1]);

      expect(user1).not.toBeNull();
      expect(user2).not.toBeNull();
      expect(user1!.id).not.toBe(user2!.id);
      expect(user1!.email).toBe('active.user1@example.com');
      expect(user2!.email).toBe('active.user2@example.com');
    });

    it('should return inactive user when queried by ID', async () => {
      const inactiveUser = await getUserById(createdUserIds[2]);

      expect(inactiveUser).not.toBeNull();
      expect(inactiveUser!.is_active).toBe(false);
      expect(inactiveUser!.email).toBe('inactive.user@example.com');
    });
  });

  describe('getUserByEmail', () => {
    it('should return user when email exists', async () => {
      const user = await getUserByEmail('active.user1@example.com');

      expect(user).not.toBeNull();
      expect(user!.email).toBe('active.user1@example.com');
      expect(user!.username).toBe('activeuser1');
      expect(user!.first_name).toBe('Active');
      expect(user!.last_name).toBe('User1');
      expect(user!.is_active).toBe(true);
      expect(user!.created_at).toBeInstanceOf(Date);
      expect(user!.updated_at).toBeInstanceOf(Date);
    });

    it('should return null when email does not exist', async () => {
      const user = await getUserByEmail('nonexistent@example.com');

      expect(user).toBeNull();
    });

    it('should return correct user for different emails', async () => {
      const user1 = await getUserByEmail('active.user1@example.com');
      const user2 = await getUserByEmail('active.user2@example.com');

      expect(user1).not.toBeNull();
      expect(user2).not.toBeNull();
      expect(user1!.id).not.toBe(user2!.id);
      expect(user1!.username).toBe('activeuser1');
      expect(user2!.username).toBe('activeuser2');
    });

    it('should return inactive user when queried by email', async () => {
      const inactiveUser = await getUserByEmail('inactive.user@example.com');

      expect(inactiveUser).not.toBeNull();
      expect(inactiveUser!.is_active).toBe(false);
      expect(inactiveUser!.username).toBe('inactiveuser');
    });

    it('should be case sensitive for email search', async () => {
      const user = await getUserByEmail('ACTIVE.USER1@EXAMPLE.COM');

      expect(user).toBeNull();
    });

    it('should handle users with null fields correctly', async () => {
      const user = await getUserByEmail('active.user2@example.com');

      expect(user).not.toBeNull();
      expect(user!.avatar_url).toBeNull();
      expect(user!.first_name).toBe('Active');
      expect(user!.last_name).toBe('User2');
    });
  });

  describe('Error handling', () => {
    it('should handle database connection errors gracefully', async () => {
      // Close database connection to simulate error
      await resetDB();
      
      await expect(getUsers()).rejects.toThrow();
      await expect(getUserById(1)).rejects.toThrow();
      await expect(getUserByEmail('test@example.com')).rejects.toThrow();
    });
  });
});