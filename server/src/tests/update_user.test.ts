import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type UpdateUserInput, type CreateUserInput } from '../schema';
import { updateUser } from '../handlers/update_user';
import { eq } from 'drizzle-orm';

// Test user data
const testUserData: CreateUserInput = {
  email: 'test@example.com',
  username: 'testuser',
  first_name: 'Test',
  last_name: 'User',
  avatar_url: 'https://example.com/avatar.jpg'
};

describe('updateUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update user with all fields', async () => {
    // Create a user first
    const [createdUser] = await db.insert(usersTable)
      .values(testUserData)
      .returning()
      .execute();

    // Update user data
    const updateInput: UpdateUserInput = {
      id: createdUser.id,
      email: 'updated@example.com',
      username: 'updateduser',
      first_name: 'Updated',
      last_name: 'Person',
      avatar_url: 'https://example.com/new-avatar.jpg',
      is_active: false
    };

    const result = await updateUser(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(createdUser.id);
    expect(result.email).toEqual('updated@example.com');
    expect(result.username).toEqual('updateduser');
    expect(result.first_name).toEqual('Updated');
    expect(result.last_name).toEqual('Person');
    expect(result.avatar_url).toEqual('https://example.com/new-avatar.jpg');
    expect(result.is_active).toEqual(false);
    expect(result.created_at).toEqual(createdUser.created_at);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(createdUser.updated_at.getTime());
  });

  it('should update user with partial fields', async () => {
    // Create a user first
    const [createdUser] = await db.insert(usersTable)
      .values(testUserData)
      .returning()
      .execute();

    // Update only some fields
    const updateInput: UpdateUserInput = {
      id: createdUser.id,
      email: 'newemail@example.com',
      first_name: 'NewFirst'
    };

    const result = await updateUser(updateInput);

    // Verify updated fields
    expect(result.email).toEqual('newemail@example.com');
    expect(result.first_name).toEqual('NewFirst');
    
    // Verify unchanged fields
    expect(result.username).toEqual(testUserData.username);
    expect(result.last_name).toEqual(testUserData.last_name);
    expect(result.avatar_url).toEqual(testUserData.avatar_url);
    expect(result.is_active).toEqual(true); // Default value
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update user with nullable fields set to null', async () => {
    // Create a user first
    const [createdUser] = await db.insert(usersTable)
      .values(testUserData)
      .returning()
      .execute();

    // Update nullable fields to null
    const updateInput: UpdateUserInput = {
      id: createdUser.id,
      first_name: null,
      last_name: null,
      avatar_url: null
    };

    const result = await updateUser(updateInput);

    // Verify nullable fields are set to null
    expect(result.first_name).toBeNull();
    expect(result.last_name).toBeNull();
    expect(result.avatar_url).toBeNull();
    
    // Verify other fields unchanged
    expect(result.email).toEqual(testUserData.email);
    expect(result.username).toEqual(testUserData.username);
    expect(result.is_active).toEqual(true);
  });

  it('should save updated user to database', async () => {
    // Create a user first
    const [createdUser] = await db.insert(usersTable)
      .values(testUserData)
      .returning()
      .execute();

    const updateInput: UpdateUserInput = {
      id: createdUser.id,
      email: 'persisted@example.com',
      username: 'persisteduser'
    };

    await updateUser(updateInput);

    // Verify changes were persisted to database
    const [updatedUser] = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, createdUser.id))
      .execute();

    expect(updatedUser.email).toEqual('persisted@example.com');
    expect(updatedUser.username).toEqual('persisteduser');
    expect(updatedUser.first_name).toEqual(testUserData.first_name);
    expect(updatedUser.last_name).toEqual(testUserData.last_name);
    expect(updatedUser.updated_at).toBeInstanceOf(Date);
    expect(updatedUser.updated_at.getTime()).toBeGreaterThan(createdUser.updated_at.getTime());
  });

  it('should throw error when user does not exist', async () => {
    const updateInput: UpdateUserInput = {
      id: 999, // Non-existent user ID
      email: 'nonexistent@example.com'
    };

    await expect(updateUser(updateInput)).rejects.toThrow(/User with id 999 not found/i);
  });

  it('should throw error for duplicate email', async () => {
    // Create two users
    const [user1] = await db.insert(usersTable)
      .values(testUserData)
      .returning()
      .execute();

    const [user2] = await db.insert(usersTable)
      .values({
        email: 'user2@example.com',
        username: 'user2',
        first_name: null,
        last_name: null,
        avatar_url: null
      })
      .returning()
      .execute();

    // Try to update user2 with user1's email
    const updateInput: UpdateUserInput = {
      id: user2.id,
      email: user1.email // This should cause a unique constraint violation
    };

    await expect(updateUser(updateInput)).rejects.toThrow();
  });

  it('should throw error for duplicate username', async () => {
    // Create two users
    const [user1] = await db.insert(usersTable)
      .values(testUserData)
      .returning()
      .execute();

    const [user2] = await db.insert(usersTable)
      .values({
        email: 'user2@example.com',
        username: 'user2',
        first_name: null,
        last_name: null,
        avatar_url: null
      })
      .returning()
      .execute();

    // Try to update user2 with user1's username
    const updateInput: UpdateUserInput = {
      id: user2.id,
      username: user1.username // This should cause a unique constraint violation
    };

    await expect(updateUser(updateInput)).rejects.toThrow();
  });

  it('should handle is_active boolean toggle correctly', async () => {
    // Create active user
    const [createdUser] = await db.insert(usersTable)
      .values({
        ...testUserData,
        is_active: true
      })
      .returning()
      .execute();

    // Deactivate user
    const updateInput: UpdateUserInput = {
      id: createdUser.id,
      is_active: false
    };

    const result = await updateUser(updateInput);

    expect(result.is_active).toEqual(false);

    // Verify in database
    const [dbUser] = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, createdUser.id))
      .execute();

    expect(dbUser.is_active).toEqual(false);
  });
});