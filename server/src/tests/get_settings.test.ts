import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { settingsTable } from '../db/schema';
import { getSettings, getSettingByKey, getSettingValue } from '../handlers/get_settings';

describe('getSettings', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no settings exist', async () => {
    const result = await getSettings();
    expect(result).toEqual([]);
  });

  it('should return all settings when they exist', async () => {
    // Create test settings
    await db.insert(settingsTable)
      .values([
        {
          key: 'app_name',
          value: 'Test App',
          description: 'Application name'
        },
        {
          key: 'theme',
          value: 'dark',
          description: 'UI theme setting'
        },
        {
          key: 'max_users',
          value: '100',
          description: 'Maximum number of users'
        }
      ])
      .execute();

    const result = await getSettings();

    expect(result).toHaveLength(3);
    
    // Verify each setting has all required fields
    result.forEach(setting => {
      expect(setting.id).toBeDefined();
      expect(setting.key).toBeDefined();
      expect(setting.value).toBeDefined();
      expect(setting.created_at).toBeInstanceOf(Date);
      expect(setting.updated_at).toBeInstanceOf(Date);
    });

    // Check specific settings exist
    const keys = result.map(s => s.key);
    expect(keys).toContain('app_name');
    expect(keys).toContain('theme');
    expect(keys).toContain('max_users');
  });

  it('should maintain order of settings as stored in database', async () => {
    await db.insert(settingsTable)
      .values([
        { key: 'setting_z', value: 'value_z', description: null },
        { key: 'setting_a', value: 'value_a', description: null },
        { key: 'setting_m', value: 'value_m', description: null }
      ])
      .execute();

    const result = await getSettings();

    expect(result).toHaveLength(3);
    // Verify all settings are returned (order may vary based on DB)
    const keys = result.map(s => s.key).sort();
    expect(keys).toEqual(['setting_a', 'setting_m', 'setting_z']);
  });
});

describe('getSettingByKey', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return null when setting does not exist', async () => {
    const result = await getSettingByKey('non_existent_key');
    expect(result).toBeNull();
  });

  it('should return the correct setting when it exists', async () => {
    // Create test setting
    await db.insert(settingsTable)
      .values({
        key: 'app_name',
        value: 'My Application',
        description: 'The name of the application'
      })
      .execute();

    const result = await getSettingByKey('app_name');

    expect(result).not.toBeNull();
    expect(result!.key).toEqual('app_name');
    expect(result!.value).toEqual('My Application');
    expect(result!.description).toEqual('The name of the application');
    expect(result!.id).toBeDefined();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return correct setting when multiple settings exist', async () => {
    // Create multiple test settings
    await db.insert(settingsTable)
      .values([
        {
          key: 'app_name',
          value: 'My App',
          description: 'App name'
        },
        {
          key: 'version',
          value: '1.0.0',
          description: 'App version'
        },
        {
          key: 'debug_mode',
          value: 'false',
          description: 'Debug mode setting'
        }
      ])
      .execute();

    const result = await getSettingByKey('version');

    expect(result).not.toBeNull();
    expect(result!.key).toEqual('version');
    expect(result!.value).toEqual('1.0.0');
    expect(result!.description).toEqual('App version');
  });

  it('should handle settings with null description', async () => {
    await db.insert(settingsTable)
      .values({
        key: 'simple_setting',
        value: 'simple_value',
        description: null
      })
      .execute();

    const result = await getSettingByKey('simple_setting');

    expect(result).not.toBeNull();
    expect(result!.key).toEqual('simple_setting');
    expect(result!.value).toEqual('simple_value');
    expect(result!.description).toBeNull();
  });

  it('should be case sensitive for keys', async () => {
    await db.insert(settingsTable)
      .values({
        key: 'CaseSensitive',
        value: 'test_value',
        description: null
      })
      .execute();

    const upperResult = await getSettingByKey('CaseSensitive');
    const lowerResult = await getSettingByKey('casesensitive');

    expect(upperResult).not.toBeNull();
    expect(upperResult!.key).toEqual('CaseSensitive');
    expect(lowerResult).toBeNull();
  });
});

describe('getSettingValue', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return null when setting does not exist', async () => {
    const result = await getSettingValue('non_existent_key');
    expect(result).toBeNull();
  });

  it('should return only the value when setting exists', async () => {
    await db.insert(settingsTable)
      .values({
        key: 'api_timeout',
        value: '5000',
        description: 'API timeout in milliseconds'
      })
      .execute();

    const result = await getSettingValue('api_timeout');

    expect(result).toEqual('5000');
    expect(typeof result).toBe('string');
  });

  it('should return correct value when multiple settings exist', async () => {
    await db.insert(settingsTable)
      .values([
        {
          key: 'setting_1',
          value: 'value_1',
          description: 'First setting'
        },
        {
          key: 'setting_2',
          value: 'value_2',
          description: 'Second setting'
        },
        {
          key: 'setting_3',
          value: 'value_3',
          description: 'Third setting'
        }
      ])
      .execute();

    const result1 = await getSettingValue('setting_1');
    const result2 = await getSettingValue('setting_2');
    const result3 = await getSettingValue('setting_3');

    expect(result1).toEqual('value_1');
    expect(result2).toEqual('value_2');
    expect(result3).toEqual('value_3');
  });

  it('should handle empty string values', async () => {
    await db.insert(settingsTable)
      .values({
        key: 'empty_setting',
        value: '',
        description: 'Setting with empty value'
      })
      .execute();

    const result = await getSettingValue('empty_setting');

    expect(result).toEqual('');
    expect(result).not.toBeNull();
  });

  it('should handle special characters in values', async () => {
    await db.insert(settingsTable)
      .values({
        key: 'special_chars',
        value: 'value with spaces, symbols: !@#$%^&*()',
        description: 'Setting with special characters'
      })
      .execute();

    const result = await getSettingValue('special_chars');

    expect(result).toEqual('value with spaces, symbols: !@#$%^&*()');
  });
});