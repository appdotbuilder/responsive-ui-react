import { db } from '../db';
import { pagesTable, usersTable } from '../db/schema';
import { type CreatePageInput, type Page } from '../schema';
import { eq } from 'drizzle-orm';

export const createPage = async (input: CreatePageInput): Promise<Page> => {
  try {
    // Check if author exists
    const author = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.author_id))
      .limit(1)
      .execute();

    if (author.length === 0) {
      throw new Error(`Author with id ${input.author_id} does not exist`);
    }

    // Check if slug is unique
    const existingPage = await db.select()
      .from(pagesTable)
      .where(eq(pagesTable.slug, input.slug))
      .limit(1)
      .execute();

    if (existingPage.length > 0) {
      throw new Error(`Page with slug '${input.slug}' already exists`);
    }

    // Insert the new page
    const result = await db.insert(pagesTable)
      .values({
        slug: input.slug,
        title: input.title,
        content: input.content,
        meta_description: input.meta_description,
        is_published: input.is_published,
        author_id: input.author_id
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Page creation failed:', error);
    throw error;
  }
};