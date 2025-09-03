import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { Page, CreatePageInput, User } from '../../../server/src/schema';

interface PageManagerProps {
  pages: Page[];
  setPages: React.Dispatch<React.SetStateAction<Page[]>>;
  users: User[];
}

export function PageManager({ pages, setPages, users }: PageManagerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState<CreatePageInput>({
    slug: '',
    title: '',
    content: null,
    meta_description: null,
    is_published: false,
    author_id: 0
  });

  const filteredPages = pages.filter((page: Page) =>
    page.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    page.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.author_id || !formData.title || !formData.slug) return;

    setIsLoading(true);
    try {
      const response = await trpc.createPage.mutate(formData);
      setPages((prev: Page[]) => [...prev, response]);
      setFormData({
        slug: '',
        title: '',
        content: null,
        meta_description: null,
        is_published: false,
        author_id: 0
      });
      setIsDialogOpen(false);
    } catch (error) {
      console.error('Failed to create page:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            📄 Pages Management
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Create and manage your website pages
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700">
              ✨ Create Page
            </Button>
          </DialogTrigger>
          
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Page</DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Page Title *</Label>
                  <Input
                    id="title"
                    placeholder="Enter page title"
                    value={formData.title}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData((prev: CreatePageInput) => ({ ...prev, title: e.target.value }))
                    }
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="slug">URL Slug *</Label>
                  <Input
                    id="slug"
                    placeholder="page-url-slug"
                    value={formData.slug}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData((prev: CreatePageInput) => ({ ...prev, slug: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="author">Author *</Label>
                <Select
                  value={formData.author_id.toString()}
                  onValueChange={(value: string) =>
                    setFormData((prev: CreatePageInput) => ({ ...prev, author_id: parseInt(value) }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an author" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user: User) => (
                      <SelectItem key={user.id} value={user.id.toString()}>
                        {user.first_name && user.last_name 
                          ? `${user.first_name} ${user.last_name}` 
                          : user.username
                        }
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="meta_description">Meta Description</Label>
                <Input
                  id="meta_description"
                  placeholder="SEO meta description"
                  value={formData.meta_description || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev: CreatePageInput) => ({
                      ...prev,
                      meta_description: e.target.value || null
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">Content</Label>
                <Textarea
                  id="content"
                  placeholder="Page content..."
                  rows={6}
                  value={formData.content || ''}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setFormData((prev: CreatePageInput) => ({
                      ...prev,
                      content: e.target.value || null
                    }))
                  }
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_published"
                  checked={formData.is_published}
                  onCheckedChange={(checked: boolean) =>
                    setFormData((prev: CreatePageInput) => ({ ...prev, is_published: checked }))
                  }
                />
                <Label htmlFor="is_published">Publish immediately</Label>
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
                  {isLoading ? 'Creating...' : 'Create Page'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Input
          placeholder="🔍 Search pages..."
          value={searchTerm}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />
      </div>

      {/* Pages Grid */}
      {filteredPages.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-6xl mb-4">📝</div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
              {pages.length === 0 ? 'No Pages Yet' : 'No Pages Found'}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-4">
              {pages.length === 0 
                ? 'Get started by creating your first page!'
                : 'Try adjusting your search terms.'
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPages.map((page: Page) => {
            const author = users.find((user: User) => user.id === page.author_id);
            
            return (
              <Card key={page.id} className="group hover:shadow-lg transition-all duration-200 hover:-translate-y-1">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {page.title}
                    </CardTitle>
                    <Badge variant={page.is_published ? "default" : "secondary"}>
                      {page.is_published ? "Published" : "Draft"}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    /{page.slug}
                  </p>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {page.meta_description && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                      {page.meta_description}
                    </p>
                  )}
                  
                  {page.content && (
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      <p className="line-clamp-3">{page.content}</p>
                    </div>
                  )}
                  
                  <Separator />
                  
                  <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
                    <span>
                      By {author ? 
                        (author.first_name && author.last_name 
                          ? `${author.first_name} ${author.last_name}` 
                          : author.username
                        ) 
                        : 'Unknown'
                      }
                    </span>
                    <span>{page.created_at.toLocaleDateString()}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}