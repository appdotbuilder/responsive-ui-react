import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { pagesTable, usersTable } from '../db/schema';
import { type CreatePageInput } from '../schema';
import { createPage } from '../handlers/create_page';
import { eq } from 'drizzle-orm';

// Test user data
const testUser = {
  email: 'author@example.com',
  username: 'testauthor',
  first_name: 'Test',
  last_name: 'Author',
  avatar_url: null
};

// Complete test input with all fields
const testInput: CreatePageInput = {
  slug: 'test-page',
  title: 'Test Page',
  content: 'This is test content for the page.',
  meta_description: 'A test page for testing purposes',
  is_published: false,
  author_id: 1 // Will be set after creating test user
};

describe('createPage', () => {
  let testUserId: number;

  beforeEach(async () => {
    await createDB();
    
    // Create a test user first (required for author_id foreign key)
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    
    testUserId = userResult[0].id;
    testInput.author_id = testUserId;
  });

  afterEach(resetDB);

  it('should create a page successfully', async () => {
    const result = await createPage(testInput);

    // Verify all fields are correctly set
    expect(result.slug).toEqual('test-page');
    expect(result.title).toEqual('Test Page');
    expect(result.content).toEqual('This is test content for the page.');
    expect(result.meta_description).toEqual('A test page for testing purposes');
    expect(result.is_published).toEqual(false);
    expect(result.author_id).toEqual(testUserId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save page to database', async () => {
    const result = await createPage(testInput);

    // Query the database to verify persistence
    const pages = await db.select()
      .from(pagesTable)
      .where(eq(pagesTable.id, result.id))
      .execute();

    expect(pages).toHaveLength(1);
    expect(pages[0].slug).toEqual('test-page');
    expect(pages[0].title).toEqual('Test Page');
    expect(pages[0].content).toEqual('This is test content for the page.');
    expect(pages[0].meta_description).toEqual('A test page for testing purposes');
    expect(pages[0].is_published).toEqual(false);
    expect(pages[0].author_id).toEqual(testUserId);
    expect(pages[0].created_at).toBeInstanceOf(Date);
    expect(pages[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle nullable fields correctly', async () => {
    const minimalInput: CreatePageInput = {
      slug: 'minimal-page',
      title: 'Minimal Page',
      content: null,
      meta_description: null,
      is_published: true,
      author_id: testUserId
    };

    const result = await createPage(minimalInput);

    expect(result.slug).toEqual('minimal-page');
    expect(result.title).toEqual('Minimal Page');
    expect(result.content).toBeNull();
    expect(result.meta_description).toBeNull();
    expect(result.is_published).toEqual(true);
    expect(result.author_id).toEqual(testUserId);
  });

  it('should throw error for non-existent author', async () => {
    const inputWithInvalidAuthor: CreatePageInput = {
      ...testInput,
      author_id: 99999 // Non-existent author ID
    };

    await expect(createPage(inputWithInvalidAuthor))
      .rejects
      .toThrow(/Author with id 99999 does not exist/i);
  });

  it('should throw error for duplicate slug', async () => {
    // Create first page
    await createPage(testInput);

    // Try to create another page with same slug
    const duplicateInput: CreatePageInput = {
      ...testInput,
      title: 'Different Title' // Different title but same slug
    };

    await expect(createPage(duplicateInput))
      .rejects
      .toThrow(/Page with slug 'test-page' already exists/i);
  });

  it('should allow different slugs for different pages', async () => {
    // Create first page
    const result1 = await createPage(testInput);

    // Create second page with different slug
    const secondInput: CreatePageInput = {
      ...testInput,
      slug: 'different-page',
      title: 'Different Page'
    };

    const result2 = await createPage(secondInput);

    // Verify both pages exist and are different
    expect(result1.id).not.toEqual(result2.id);
    expect(result1.slug).toEqual('test-page');
    expect(result2.slug).toEqual('different-page');

    // Verify both are in database
    const allPages = await db.select()
      .from(pagesTable)
      .execute();

    expect(allPages).toHaveLength(2);
  });

  it('should set timestamps correctly', async () => {
    const beforeCreation = new Date();
    const result = await createPage(testInput);
    const afterCreation = new Date();

    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.created_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.created_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.updated_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
  });
});