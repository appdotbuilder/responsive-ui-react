import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { pagesTable, usersTable } from '../db/schema';
import { type UpdatePageInput, type CreateUserInput } from '../schema';
import { updatePage } from '../handlers/update_page';
import { eq } from 'drizzle-orm';

// Test data
const testUser: CreateUserInput = {
  email: 'author@test.com',
  username: 'testauthor',
  first_name: 'Test',
  last_name: 'Author',
  avatar_url: null
};

const testPageData = {
  slug: 'original-page',
  title: 'Original Page Title',
  content: 'Original page content',
  meta_description: 'Original meta description',
  is_published: false,
  author_id: 1
};

describe('updatePage', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a page with all fields', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values({
        email: testUser.email,
        username: testUser.username,
        first_name: testUser.first_name,
        last_name: testUser.last_name,
        avatar_url: testUser.avatar_url
      })
      .returning()
      .execute();

    // Create test page
    const pageResult = await db.insert(pagesTable)
      .values({
        ...testPageData,
        author_id: userResult[0].id
      })
      .returning()
      .execute();

    const pageId = pageResult[0].id;

    const updateInput: UpdatePageInput = {
      id: pageId,
      slug: 'updated-page',
      title: 'Updated Page Title',
      content: 'Updated page content',
      meta_description: 'Updated meta description',
      is_published: true
    };

    const result = await updatePage(updateInput);

    // Verify all fields were updated
    expect(result.id).toEqual(pageId);
    expect(result.slug).toEqual('updated-page');
    expect(result.title).toEqual('Updated Page Title');
    expect(result.content).toEqual('Updated page content');
    expect(result.meta_description).toEqual('Updated meta description');
    expect(result.is_published).toEqual(true);
    expect(result.author_id).toEqual(userResult[0].id); // Should remain unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at > result.created_at).toBe(true);
  });

  it('should update only provided fields (partial update)', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values({
        email: testUser.email,
        username: testUser.username,
        first_name: testUser.first_name,
        last_name: testUser.last_name,
        avatar_url: testUser.avatar_url
      })
      .returning()
      .execute();

    // Create test page
    const pageResult = await db.insert(pagesTable)
      .values({
        ...testPageData,
        author_id: userResult[0].id
      })
      .returning()
      .execute();

    const pageId = pageResult[0].id;

    // Update only title and is_published
    const updateInput: UpdatePageInput = {
      id: pageId,
      title: 'Partially Updated Title',
      is_published: true
    };

    const result = await updatePage(updateInput);

    // Verify only specified fields were updated
    expect(result.id).toEqual(pageId);
    expect(result.slug).toEqual('original-page'); // Should remain unchanged
    expect(result.title).toEqual('Partially Updated Title'); // Should be updated
    expect(result.content).toEqual('Original page content'); // Should remain unchanged
    expect(result.meta_description).toEqual('Original meta description'); // Should remain unchanged
    expect(result.is_published).toEqual(true); // Should be updated
    expect(result.author_id).toEqual(userResult[0].id); // Should remain unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update page in database', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values({
        email: testUser.email,
        username: testUser.username,
        first_name: testUser.first_name,
        last_name: testUser.last_name,
        avatar_url: testUser.avatar_url
      })
      .returning()
      .execute();

    // Create test page
    const pageResult = await db.insert(pagesTable)
      .values({
        ...testPageData,
        author_id: userResult[0].id
      })
      .returning()
      .execute();

    const pageId = pageResult[0].id;

    const updateInput: UpdatePageInput = {
      id: pageId,
      title: 'Database Updated Title',
      is_published: true
    };

    await updatePage(updateInput);

    // Verify changes were persisted in database
    const updatedPages = await db.select()
      .from(pagesTable)
      .where(eq(pagesTable.id, pageId))
      .execute();

    expect(updatedPages).toHaveLength(1);
    const updatedPage = updatedPages[0];
    expect(updatedPage.title).toEqual('Database Updated Title');
    expect(updatedPage.is_published).toEqual(true);
    expect(updatedPage.slug).toEqual('original-page'); // Should remain unchanged
    expect(updatedPage.updated_at).toBeInstanceOf(Date);
  });

  it('should handle null values correctly', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values({
        email: testUser.email,
        username: testUser.username,
        first_name: testUser.first_name,
        last_name: testUser.last_name,
        avatar_url: testUser.avatar_url
      })
      .returning()
      .execute();

    // Create test page
    const pageResult = await db.insert(pagesTable)
      .values({
        ...testPageData,
        author_id: userResult[0].id
      })
      .returning()
      .execute();

    const pageId = pageResult[0].id;

    // Update with null values
    const updateInput: UpdatePageInput = {
      id: pageId,
      content: null,
      meta_description: null
    };

    const result = await updatePage(updateInput);

    expect(result.content).toBeNull();
    expect(result.meta_description).toBeNull();
    expect(result.title).toEqual('Original Page Title'); // Should remain unchanged
  });

  it('should throw error for non-existent page', async () => {
    const updateInput: UpdatePageInput = {
      id: 999, // Non-existent ID
      title: 'Should Not Work'
    };

    await expect(updatePage(updateInput)).rejects.toThrow(/Page with id 999 not found/i);
  });

  it('should throw error for duplicate slug', async () => {
    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values({
        email: testUser.email,
        username: testUser.username,
        first_name: testUser.first_name,
        last_name: testUser.last_name,
        avatar_url: testUser.avatar_url
      })
      .returning()
      .execute();

    // Create first page
    const page1Result = await db.insert(pagesTable)
      .values({
        slug: 'existing-slug',
        title: 'First Page',
        content: null,
        meta_description: null,
        is_published: false,
        author_id: userResult[0].id
      })
      .returning()
      .execute();

    // Create second page
    const page2Result = await db.insert(pagesTable)
      .values({
        slug: 'different-slug',
        title: 'Second Page',
        content: null,
        meta_description: null,
        is_published: false,
        author_id: userResult[0].id
      })
      .returning()
      .execute();

    // Try to update second page with first page's slug
    const updateInput: UpdatePageInput = {
      id: page2Result[0].id,
      slug: 'existing-slug' // This should cause a duplicate key error
    };

    await expect(updatePage(updateInput)).rejects.toThrow(/duplicate key value/i);
  });
});