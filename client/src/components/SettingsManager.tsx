import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { Setting, UpsertSettingInput } from '../../../server/src/schema';

interface SettingsManagerProps {
  settings: Setting[];
  setSettings: React.Dispatch<React.SetStateAction<Setting[]>>;
}

export function SettingsManager({ settings, setSettings }: SettingsManagerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState<UpsertSettingInput>({
    key: '',
    value: '',
    description: null
  });

  const filteredSettings = settings.filter((setting: Setting) =>
    setting.key.toLowerCase().includes(searchTerm.toLowerCase()) ||
    setting.value.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (setting.description && setting.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.key || !formData.value) return;

    setIsLoading(true);
    try {
      const response = await trpc.upsertSetting.mutate(formData);
      
      // Update existing setting or add new one
      setSettings((prev: Setting[]) => {
        const existingIndex = prev.findIndex((s: Setting) => s.key === response.key);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = response;
          return updated;
        } else {
          return [...prev, response];
        }
      });

      setFormData({
        key: '',
        value: '',
        description: null
      });
      setIsDialogOpen(false);
    } catch (error) {
      console.error('Failed to upsert setting:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getSettingIcon = (key: string) => {
    const lowerKey = key.toLowerCase();
    if (lowerKey.includes('email')) return '📧';
    if (lowerKey.includes('theme') || lowerKey.includes('color')) return '🎨';
    if (lowerKey.includes('url') || lowerKey.includes('domain')) return '🔗';
    if (lowerKey.includes('api')) return '🔌';
    if (lowerKey.includes('title') || lowerKey.includes('name')) return '🏷️';
    if (lowerKey.includes('logo')) return '🖼️';
    if (lowerKey.includes('seo')) return '📊';
    if (lowerKey.includes('social')) return '👥';
    if (lowerKey.includes('analytics')) return '📈';
    if (lowerKey.includes('cache')) return '⚡';
    return '⚙️';
  };

  const getSettingCategory = (key: string) => {
    const lowerKey = key.toLowerCase();
    if (lowerKey.includes('email') || lowerKey.includes('smtp')) return 'Email';
    if (lowerKey.includes('theme') || lowerKey.includes('ui') || lowerKey.includes('color')) return 'Appearance';
    if (lowerKey.includes('api') || lowerKey.includes('webhook')) return 'API';
    if (lowerKey.includes('seo') || lowerKey.includes('meta')) return 'SEO';
    if (lowerKey.includes('social') || lowerKey.includes('facebook') || lowerKey.includes('twitter')) return 'Social';
    if (lowerKey.includes('analytics') || lowerKey.includes('tracking')) return 'Analytics';
    if (lowerKey.includes('cache') || lowerKey.includes('redis')) return 'Performance';
    if (lowerKey.includes('site') || lowerKey.includes('title') || lowerKey.includes('description')) return 'General';
    return 'Other';
  };

  // Group settings by category
  const groupedSettings = filteredSettings.reduce((groups: Record<string, Setting[]>, setting: Setting) => {
    const category = getSettingCategory(setting.key);
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(setting);
    return groups;
  }, {});

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            ⚙️ Settings Management
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Configure your application settings and preferences
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700">
              ➕ Add Setting
            </Button>
          </DialogTrigger>
          
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create or Update Setting</DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="key">Setting Key *</Label>
                <Input
                  id="key"
                  placeholder="site.title"
                  value={formData.key}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: UpsertSettingInput) => ({ ...prev, key: e.target.value }))
                  }
                  required
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Use dot notation for nested keys (e.g., site.title, email.smtp.host)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="value">Value *</Label>
                <Textarea
                  id="value"
                  placeholder="Setting value"
                  rows={3}
                  value={formData.value}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setFormData((prev: UpsertSettingInput) => ({ ...prev, value: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Optional description of what this setting does"
                  rows={2}
                  value={formData.description || ''}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setFormData((prev: UpsertSettingInput) => ({
                      ...prev,
                      description: e.target.value || null
                    }))
                  }
                />
              </div>

              <Separator />

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving...' : 'Save Setting'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Input
          placeholder="🔍 Search settings..."
          value={searchTerm}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />
      </div>

      {/* Settings by Category */}
      {Object.keys(groupedSettings).length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-6xl mb-4">⚙️</div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
              {settings.length === 0 ? 'No Settings Yet' : 'No Settings Found'}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-4">
              {settings.length === 0 
                ? 'Configure your first application setting!'
                : 'Try adjusting your search terms.'
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedSettings).map(([category, categorySettings]) => (
            <div key={category}>
              <div className="flex items-center space-x-2 mb-4">
                <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {category}
                </h3>
                <Badge variant="secondary">
                  {categorySettings.length}
                </Badge>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {categorySettings.map((setting: Setting) => (
                  <Card key={setting.id} className="group hover:shadow-lg transition-all duration-200 hover:-translate-y-1">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="text-2xl">{getSettingIcon(setting.key)}</span>
                          <CardTitle className="text-lg font-medium text-slate-900 dark:text-slate-100 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                            {setting.key}
                          </CardTitle>
                        </div>
                        <Badge variant="outline">
                          {getSettingCategory(setting.key)}
                        </Badge>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          Value
                        </Label>
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-md">
                          <code className="text-sm text-slate-700 dark:text-slate-300 break-all">
                            {setting.value}
                          </code>
                        </div>
                      </div>
                      
                      {setting.description && (
                        <div className="space-y-2">
                          <Label className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            Description
                          </Label>
                          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {setting.description}
                          </p>
                        </div>
                      )}
                      
                      <Separator />
                      
                      <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
                        <span>ID: {setting.id}</span>
                        <span>Updated {setting.updated_at.toLocaleDateString()}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}