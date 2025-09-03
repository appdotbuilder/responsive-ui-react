import { db } from '../db';
import { settingsTable } from '../db/schema';
import { type UpsertSettingInput, type Setting } from '../schema';

export const upsertSetting = async (input: UpsertSettingInput): Promise<Setting> => {
  try {
    // Use PostgreSQL's INSERT ... ON CONFLICT DO UPDATE pattern
    const result = await db.insert(settingsTable)
      .values({
        key: input.key,
        value: input.value,
        description: input.description
      })
      .onConflictDoUpdate({
        target: settingsTable.key,
        set: {
          value: input.value,
          description: input.description,
          updated_at: new Date()
        }
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Setting upsert failed:', error);
    throw error;
  }
};