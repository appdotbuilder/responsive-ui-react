import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import { 
  createUserInputSchema, 
  updateUserInputSchema,
  createPageInputSchema,
  updatePageInputSchema,
  createMenuItemInputSchema,
  updateMenuItemInputSchema,
  upsertSettingInputSchema
} from './schema';

// Import handlers
import { createUser } from './handlers/create_user';
import { getUsers, getUserById, getUserByEmail } from './handlers/get_users';
import { updateUser } from './handlers/update_user';
import { createPage } from './handlers/create_page';
import { getPages, getPublishedPages, getPageById, getPageBySlug } from './handlers/get_pages';
import { updatePage } from './handlers/update_page';
import { createMenuItem } from './handlers/create_menu_item';
import { getMenuItems, getActiveMenuItems, getTopLevelMenuItems } from './handlers/get_menu_items';
import { updateMenuItem } from './handlers/update_menu_item';
import { getSettings, getSettingByKey, getSettingValue } from './handlers/get_settings';
import { upsertSetting } from './handlers/upsert_setting';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check endpoint
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User management routes
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),
  
  getUsers: publicProcedure
    .query(() => getUsers()),
  
  getUserById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getUserById(input.id)),
  
  getUserByEmail: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .query(({ input }) => getUserByEmail(input.email)),
  
  updateUser: publicProcedure
    .input(updateUserInputSchema)
    .mutation(({ input }) => updateUser(input)),

  // Page/Content management routes
  createPage: publicProcedure
    .input(createPageInputSchema)
    .mutation(({ input }) => createPage(input)),
  
  getPages: publicProcedure
    .query(() => getPages()),
  
  getPublishedPages: publicProcedure
    .query(() => getPublishedPages()),
  
  getPageById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getPageById(input.id)),
  
  getPageBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(({ input }) => getPageBySlug(input.slug)),
  
  updatePage: publicProcedure
    .input(updatePageInputSchema)
    .mutation(({ input }) => updatePage(input)),

  // Menu item management routes
  createMenuItem: publicProcedure
    .input(createMenuItemInputSchema)
    .mutation(({ input }) => createMenuItem(input)),
  
  getMenuItems: publicProcedure
    .query(() => getMenuItems()),
  
  getActiveMenuItems: publicProcedure
    .query(() => getActiveMenuItems()),
  
  getTopLevelMenuItems: publicProcedure
    .query(() => getTopLevelMenuItems()),
  
  updateMenuItem: publicProcedure
    .input(updateMenuItemInputSchema)
    .mutation(({ input }) => updateMenuItem(input)),

  // Settings management routes
  getSettings: publicProcedure
    .query(() => getSettings()),
  
  getSettingByKey: publicProcedure
    .input(z.object({ key: z.string() }))
    .query(({ input }) => getSettingByKey(input.key)),
  
  getSettingValue: publicProcedure
    .input(z.object({ key: z.string() }))
    .query(({ input }) => getSettingValue(input.key)),
  
  upsertSetting: publicProcedure
    .input(upsertSettingInputSchema)
    .mutation(({ input }) => upsertSetting(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();