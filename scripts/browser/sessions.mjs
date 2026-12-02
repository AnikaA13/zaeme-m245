import process from 'node:process';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { api, browserPort, localStatus } from '../database/local.mjs';

export async function openBrowserSessions(t, fixture, users, offset) {
  process.env.VITE_SUPABASE_URL = api;
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY =
    localStatus().PUBLISHABLE_KEY || fixture.guest;
  const port = browserPort + offset,
    origin = 'http://127.0.0.1:' + port;
  const server = await createServer({
    server: { host: '127.0.0.1', port, strictPort: true },
    logLevel: 'error',
  });
  await server.listen();
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const pages = await Promise.all(
    users.map(async (u) => {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        locale: 'de-CH',
      });
      page.setDefaultTimeout(10000);
      await page.goto(origin);
      await page.evaluate(
        async (tokens) => {
          const { backend } = await import('/src/lib/supabase/client.ts');
          if ((await backend().auth.setSession(tokens)).error)
            throw Error('Testanmeldung fehlgeschlagen');
        },
        { access_token: u.jwt, refresh_token: u.refresh },
      );
      await page.getByRole('navigation').waitFor();
      return page;
    }),
  );
  return { origin, pages };
}
