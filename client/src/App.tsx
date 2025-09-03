import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { trpc } from '@/utils/trpc';
import { Navigation } from '@/components/Navigation';
import { PageManager } from '@/components/PageManager';
import { UserManager } from '@/components/UserManager';
import { SettingsManager } from '@/components/SettingsManager';
import type { User, Page, MenuItem, Setting } from '../../server/src/schema';
import './App.css';

function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<Setting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [usersData, pagesData, menuItemsData, settingsData] = await Promise.all([
        trpc.getUsers.query(),
        trpc.getPages.query(),
        trpc.getActiveMenuItems.query(),
        trpc.getSettings.query()
      ]);
      
      setUsers(usersData);
      setPages(pagesData);
      setMenuItems(menuItemsData);
      setSettings(settingsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading application...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* Navigation */}
      <Navigation menuItems={menuItems} />
      
      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 mt-16">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            📊 Content Management System
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-lg">
            Manage your website content, users, and settings with ease
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-8">
            <TabsTrigger value="dashboard" className="text-sm">
              🏠 Dashboard
            </TabsTrigger>
            <TabsTrigger value="pages" className="text-sm">
              📄 Pages
            </TabsTrigger>
            <TabsTrigger value="users" className="text-sm">
              👥 Users
            </TabsTrigger>
            <TabsTrigger value="settings" className="text-sm">
              ⚙️ Settings
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Stats Cards */}
              <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">Total Pages</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{pages.length}</div>
                  <p className="text-xs opacity-80 mt-1">
                    {pages.filter(p => p.is_published).length} published
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white border-0">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">Active Users</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{users.filter(u => u.is_active).length}</div>
                  <p className="text-xs opacity-80 mt-1">
                    {users.length} total users
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white border-0">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">Menu Items</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{menuItems.length}</div>
                  <p className="text-xs opacity-80 mt-1">
                    Active navigation items
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white border-0">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{settings.length}</div>
                  <p className="text-xs opacity-80 mt-1">
                    Configuration options
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Pages */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  📄 Recent Pages
                  <Badge variant="secondary">{pages.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pages.length === 0 ? (
                  <p className="text-slate-500 dark:text-slate-400 text-center py-8">
                    No pages created yet. Create your first page to get started!
                  </p>
                ) : (
                  <div className="space-y-4">
                    {pages.slice(0, 5).map((page: Page) => (
                      <div key={page.id} className="flex items-center justify-between p-4 rounded-lg border bg-slate-50 dark:bg-slate-800/50">
                        <div className="flex-1">
                          <h3 className="font-medium text-slate-900 dark:text-slate-100">
                            {page.title}
                          </h3>
                          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                            /{page.slug}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                            Created {page.created_at.toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={page.is_published ? "default" : "secondary"}>
                            {page.is_published ? "Published" : "Draft"}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pages Tab */}
          <TabsContent value="pages">
            <PageManager pages={pages} setPages={setPages} users={users} />
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <UserManager users={users} setUsers={setUsers} />
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <SettingsManager settings={settings} setSettings={setSettings} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default App;