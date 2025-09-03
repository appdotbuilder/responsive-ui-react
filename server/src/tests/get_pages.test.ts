import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { pagesTable, usersTable } from '../db/schema';
import { getPages, getPublishedPages, getPageById, getPageBySlug } from '../handlers/get_pages';
import { eq } from 'drizzle-orm';

describe('get_pages handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Test helper to create a user first (required for foreign key)
  const createTestUser = async () => {
    const userResults = await db.insert(usersTable)
      .values({
        email: 'test@example.com',
        username: 'testuser',
        first_name: 'Test',
        last_name: 'User'
      })
      .returning()
      .execute();
    return userResults[0];
  };

  // Test helper to create test pages
  const createTestPages = async (userId: number) => {
    return await db.insert(pagesTable)
      .values([
        {
          slug: 'published-page',
          title: 'Published Page',
          content: 'This is a published page content',
          meta_description: 'Published page description',
          is_published: true,
          author_id: userId
        },
        {
          slug: 'draft-page',
          title: 'Draft Page',
          content: 'This is a draft page content',
          meta_description: 'Draft page description',
          is_published: false,
          author_id: userId
        },
        {
          slug: 'another-published',
          title: 'Another Published Page',
          content: 'Another published page content',
          meta_description: null,
          is_published: true,
          author_id: userId
        }
      ])
      .returning()
      .execute();
  };

  describe('getPages', () => {
    it('should return empty array when no pages exist', async () => {
      const result = await getPages();
      expect(result).toEqual([]);
    });

    it('should return all pages regardless of published status', async () => {
      const user = await createTestUser();
      await createTestPages(user.id);

      const result = await getPages();
      
      expect(result).toHaveLength(3);
      
      // Verify all pages are returned
      const slugs = result.map(page => page.slug);
      expect(slugs).toContain('published-page');
      expect(slugs).toContain('draft-page');
      expect(slugs).toContain('another-published');
    });

    it('should return pages with correct structure', async () => {
      const user = await createTestUser();
      await createTestPages(user.id);

      const result = await getPages();
      const page = result[0];

      expect(page.id).toBeDefined();
      expect(typeof page.slug).toBe('string');
      expect(typeof page.title).toBe('string');
      expect(typeof page.is_published).toBe('boolean');
      expect(page.author_id).toBe(user.id);
      expect(page.created_at).toBeInstanceOf(Date);
      expect(page.updated_at).toBeInstanceOf(Date);
    });
  });

  describe('getPublishedPages', () => {
    it('should return empty array when no published pages exist', async () => {
      const user = await createTestUser();
      // Create only draft page
      await db.insert(pagesTable)
        .values({
          slug: 'draft-only',
          title: 'Draft Only',
          content: 'Draft content',
          meta_description: null,
          is_published: false,
          author_id: user.id
        })
        .execute();

      const result = await getPublishedPages();
      expect(result).toEqual([]);
    });

    it('should return only published pages', async () => {
      const user = await createTestUser();
      await createTestPages(user.id);

      const result = await getPublishedPages();
      
      expect(result).toHaveLength(2);
      
      // Verify only published pages are returned
      const slugs = result.map(page => page.slug);
      expect(slugs).toContain('published-page');
      expect(slugs).toContain('another-published');
      expect(slugs).not.toContain('draft-page');

      // Verify all returned pages are published
      result.forEach(page => {
        expect(page.is_published).toBe(true);
      });
    });
  });

  describe('getPageById', () => {
    it('should return null when page does not exist', async () => {
      const result = await getPageById(999);
      expect(result).toBe(null);
    });

    it('should return the correct page by ID', async () => {
      const user = await createTestUser();
      const pages = await createTestPages(user.id);
      const targetPage = pages[0];

      const result = await getPageById(targetPage.id);
      
      expect(result).not.toBe(null);
      expect(result?.id).toBe(targetPage.id);
      expect(result?.slug).toBe('published-page');
      expect(result?.title).toBe('Published Page');
      expect(result?.content).toBe('This is a published page content');
      expect(result?.is_published).toBe(true);
      expect(result?.author_id).toBe(user.id);
    });

    it('should return draft pages as well', async () => {
      const user = await createTestUser();
      const pages = await createTestPages(user.id);
      
      // Find the draft page
      const draftPage = pages.find(p => p.slug === 'draft-page');
      expect(draftPage).toBeDefined();

      const result = await getPageById(draftPage!.id);
      
      expect(result).not.toBe(null);
      expect(result?.is_published).toBe(false);
      expect(result?.title).toBe('Draft Page');
    });
  });

  describe('getPageBySlug', () => {
    it('should return null when page with slug does not exist', async () => {
      const result = await getPageBySlug('non-existent-slug');
      expect(result).toBe(null);
    });

    it('should return the correct page by slug', async () => {
      const user = await createTestUser();
      await createTestPages(user.id);

      const result = await getPageBySlug('published-page');
      
      expect(result).not.toBe(null);
      expect(result?.slug).toBe('published-page');
      expect(result?.title).toBe('Published Page');
      expect(result?.content).toBe('This is a published page content');
      expect(result?.meta_description).toBe('Published page description');
      expect(result?.is_published).toBe(true);
      expect(result?.author_id).toBe(user.id);
    });

    it('should return draft pages as well', async () => {
      const user = await createTestUser();
      await createTestPages(user.id);

      const result = await getPageBySlug('draft-page');
      
      expect(result).not.toBe(null);
      expect(result?.slug).toBe('draft-page');
      expect(result?.is_published).toBe(false);
      expect(result?.title).toBe('Draft Page');
    });

    it('should handle pages with null meta_description', async () => {
      const user = await createTestUser();
      await createTestPages(user.id);

      const result = await getPageBySlug('another-published');
      
      expect(result).not.toBe(null);
      expect(result?.meta_description).toBe(null);
      expect(result?.title).toBe('Another Published Page');
    });
  });

  describe('database integrity', () => {
    it('should maintain referential integrity with author', async () => {
      const user = await createTestUser();
      await createTestPages(user.id);

      // Verify pages are linked to correct author
      const pages = await getPages();
      pages.forEach(page => {
        expect(page.author_id).toBe(user.id);
      });

      // Verify author exists in database
      const authors = await db.select()
        .from(usersTable)
        .where(eq(usersTable.id, user.id))
        .execute();
      expect(authors).toHaveLength(1);
    });

    it('should handle pages with different content types', async () => {
      const user = await createTestUser();
      
      // Create page with null content
      await db.insert(pagesTable)
        .values({
          slug: 'empty-content',
          title: 'Empty Content Page',
          content: null,
          meta_description: null,
          is_published: true,
          author_id: user.id
        })
        .execute();

      const result = await getPageBySlug('empty-content');
      
      expect(result).not.toBe(null);
      expect(result?.content).toBe(null);
      expect(result?.title).toBe('Empty Content Page');
    });
  });
});