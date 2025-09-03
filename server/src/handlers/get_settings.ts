import { db } from '../db';
import { settingsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type Setting } from '../schema';

export const getSettings = async (): Promise<Setting[]> => {
  try {
    const results = await db.select()
      .from(settingsTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch settings:', error);
    throw error;
  }
};

export const getSettingByKey = async (key: string): Promise<Setting | null> => {
  try {
    const results = await db.select()
      .from(settingsTable)
      .where(eq(settingsTable.key, key))
      .execute();

    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error('Failed to fetch setting by key:', error);
    throw error;
  }
};

export const getSettingValue = async (key: string): Promise<string | null> => {
  try {
    const setting = await getSettingByKey(key);
    return setting ? setting.value : null;
  } catch (error) {
    console.error('Failed to fetch setting value:', error);
    throw error;
  }
};