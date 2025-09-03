import { db } from '../db';
import { usersTable } from '../db/schema';
import { type User } from '../schema';
import { eq, and, SQL } from 'drizzle-orm';

export const getUsers = async (filters: { 
  is_active?: boolean;
  limit?: number;
  offset?: number;
} = {}): Promise<User[]> => {
  try {
    // Build conditions array
    const conditions: SQL<unknown>[] = [];

    // Filter by active status if provided
    if (filters.is_active !== undefined) {
      conditions.push(eq(usersTable.is_active, filters.is_active));
    }

    // Build query with proper type handling
    const baseQuery = db.select().from(usersTable);
    
    // Apply where clause if conditions exist
    const queryWithWhere = conditions.length > 0
      ? baseQuery.where(conditions.length === 1 ? conditions[0] : and(...conditions))
      : baseQuery;

    // Apply pagination
    const limit = filters.limit ?? 50; // Default limit
    const offset = filters.offset ?? 0; // Default offset
    
    const results = await queryWithWhere.limit(limit).offset(offset).execute();
    return results;
  } catch (error) {
    console.error('Failed to fetch users:', error);
    throw error;
  }
};

export const getUserById = async (id: number): Promise<User | null> => {
  try {
    const results = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, id))
      .limit(1)
      .execute();

    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error('Failed to fetch user by ID:', error);
    throw error;
  }
};

export const getUserByEmail = async (email: string): Promise<User | null> => {
  try {
    const results = await db.select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1)
      .execute();

    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error('Failed to fetch user by email:', error);
    throw error;
  }
};