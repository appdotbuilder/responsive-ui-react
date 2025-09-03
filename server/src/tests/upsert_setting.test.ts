import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { settingsTable } from '../db/schema';
import { type UpsertSettingInput } from '../schema';
import { upsertSetting } from '../handlers/upsert_setting';
import { eq } from 'drizzle-orm';

// Test input for creating a new setting
const testInput: UpsertSettingInput = {
  key: 'site_title',
  value: 'My Awesome Site',
  description: 'The title of the website'
};

// Test input for updating a setting
const updateInput: UpsertSettingInput = {
  key: 'site_title',
  value: 'My Updated Site Title',
  description: 'The updated title of the website'
};

describe('upsertSetting', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a new setting when key does not exist', async () => {
    const result = await upsertSetting(testInput);

    // Basic field validation
    expect(result.key).toEqual('site_title');
    expect(result.value).toEqual('My Awesome Site');
    expect(result.description).toEqual('The title of the website');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save new setting to database', async () => {
    const result = await upsertSetting(testInput);

    // Query database to verify the setting was saved
    const settings = await db.select()
      .from(settingsTable)
      .where(eq(settingsTable.id, result.id))
      .execute();

    expect(settings).toHaveLength(1);
    expect(settings[0].key).toEqual('site_title');
    expect(settings[0].value).toEqual('My Awesome Site');
    expect(settings[0].description).toEqual('The title of the website');
    expect(settings[0].created_at).toBeInstanceOf(Date);
    expect(settings[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update existing setting when key already exists', async () => {
    // First, create a setting
    const originalSetting = await upsertSetting(testInput);
    const originalUpdatedAt = originalSetting.updated_at;

    // Wait a small amount to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    // Then update it with the same key
    const updatedSetting = await upsertSetting(updateInput);

    // Should have same ID but updated values
    expect(updatedSetting.id).toEqual(originalSetting.id);
    expect(updatedSetting.key).toEqual('site_title');
    expect(updatedSetting.value).toEqual('My Updated Site Title');
    expect(updatedSetting.description).toEqual('The updated title of the website');
    expect(updatedSetting.created_at).toEqual(originalSetting.created_at);
    expect(updatedSetting.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });

  it('should verify only one record exists after upsert operations', async () => {
    // Create initial setting
    await upsertSetting(testInput);

    // Update the same setting
    await upsertSetting(updateInput);

    // Verify only one record exists with this key
    const settings = await db.select()
      .from(settingsTable)
      .where(eq(settingsTable.key, 'site_title'))
      .execute();

    expect(settings).toHaveLength(1);
    expect(settings[0].value).toEqual('My Updated Site Title');
    expect(settings[0].description).toEqual('The updated title of the website');
  });

  it('should handle setting with null description', async () => {
    const inputWithNullDescription: UpsertSettingInput = {
      key: 'api_endpoint',
      value: 'https://api.example.com',
      description: null
    };

    const result = await upsertSetting(inputWithNullDescription);

    expect(result.key).toEqual('api_endpoint');
    expect(result.value).toEqual('https://api.example.com');
    expect(result.description).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update setting from non-null to null description', async () => {
    // Create setting with description
    await upsertSetting(testInput);

    // Update to null description
    const nullDescInput: UpsertSettingInput = {
      key: 'site_title',
      value: 'Site with no description',
      description: null
    };

    const result = await upsertSetting(nullDescInput);

    expect(result.key).toEqual('site_title');
    expect(result.value).toEqual('Site with no description');
    expect(result.description).toBeNull();
  });

  it('should handle multiple different settings', async () => {
    const setting1: UpsertSettingInput = {
      key: 'theme_color',
      value: '#3498db',
      description: 'Primary theme color'
    };

    const setting2: UpsertSettingInput = {
      key: 'max_upload_size',
      value: '10485760',
      description: 'Maximum file upload size in bytes'
    };

    const result1 = await upsertSetting(setting1);
    const result2 = await upsertSetting(setting2);

    // Verify both settings exist
    expect(result1.key).toEqual('theme_color');
    expect(result2.key).toEqual('max_upload_size');
    expect(result1.id).not.toEqual(result2.id);

    // Verify in database
    const allSettings = await db.select()
      .from(settingsTable)
      .execute();

    expect(allSettings).toHaveLength(2);
    const keys = allSettings.map(s => s.key).sort();
    expect(keys).toEqual(['max_upload_size', 'theme_color']);
  });
});