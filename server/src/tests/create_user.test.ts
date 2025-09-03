import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { createUser } from '../handlers/create_user';
import { eq } from 'drizzle-orm';

// Test inputs with all required fields
const testInput: CreateUserInput = {
  email: 'test@example.com',
  username: 'testuser',
  first_name: 'Test',
  last_name: 'User',
  avatar_url: 'https://example.com/avatar.jpg'
};

const minimalInput: CreateUserInput = {
  email: 'minimal@example.com',
  username: 'minimal',
  first_name: null,
  last_name: null,
  avatar_url: null
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a user with all fields', async () => {
    const result = await createUser(testInput);

    // Basic field validation
    expect(result.email).toEqual('test@example.com');
    expect(result.username).toEqual('testuser');
    expect(result.first_name).toEqual('Test');
    expect(result.last_name).toEqual('User');
    expect(result.avatar_url).toEqual('https://example.com/avatar.jpg');
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a user with minimal fields (nulls allowed)', async () => {
    const result = await createUser(minimalInput);

    expect(result.email).toEqual('minimal@example.com');
    expect(result.username).toEqual('minimal');
    expect(result.first_name).toBeNull();
    expect(result.last_name).toBeNull();
    expect(result.avatar_url).toBeNull();
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save user to database', async () => {
    const result = await createUser(testInput);

    // Query using proper drizzle syntax
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].email).toEqual('test@example.com');
    expect(users[0].username).toEqual('testuser');
    expect(users[0].first_name).toEqual('Test');
    expect(users[0].is_active).toEqual(true);
    expect(users[0].created_at).toBeInstanceOf(Date);
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should enforce email uniqueness', async () => {
    // Create first user
    await createUser(testInput);

    // Attempt to create second user with same email
    const duplicateEmailInput: CreateUserInput = {
      ...testInput,
      username: 'differentuser'
    };

    await expect(createUser(duplicateEmailInput)).rejects.toThrow(/duplicate key value violates unique constraint/i);
  });

  it('should enforce username uniqueness', async () => {
    // Create first user
    await createUser(testInput);

    // Attempt to create second user with same username
    const duplicateUsernameInput: CreateUserInput = {
      ...testInput,
      email: 'different@example.com'
    };

    await expect(createUser(duplicateUsernameInput)).rejects.toThrow(/duplicate key value violates unique constraint/i);
  });

  it('should set default values correctly', async () => {
    const result = await createUser(testInput);

    // Verify defaults are applied
    expect(result.is_active).toEqual(true);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    
    // Verify timestamps are recent (within last minute)
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60000);
    
    expect(result.created_at >= oneMinuteAgo).toBe(true);
    expect(result.updated_at >= oneMinuteAgo).toBe(true);
  });

  it('should handle multiple users correctly', async () => {
    // Create multiple users
    const user1 = await createUser(testInput);
    const user2 = await createUser({
      email: 'user2@example.com',
      username: 'user2',
      first_name: 'User',
      last_name: 'Two',
      avatar_url: null
    });

    // Verify both exist in database
    const allUsers = await db.select()
      .from(usersTable)
      .execute();

    expect(allUsers).toHaveLength(2);
    
    const emails = allUsers.map(u => u.email).sort();
    expect(emails).toEqual(['test@example.com', 'user2@example.com']);
    
    // Verify different IDs
    expect(user1.id).not.toEqual(user2.id);
  });
});