import { test as base, expect, pane, openUrl } from './fixtures';
import { localTlsContext } from './fixtures/tls';

// R-104: a stand-in for Meet that, like the signed-in service, refuses requests marked as a frame.
const test = base.extend({
  context: async ({ profile }, use) => {
    const fixture = await localTlsContext(profile, ['meet.google.com', 'mail.google.com'], (request, response) => {
      const dest = String(request.headers['sec-fetch-dest']);
      response.setHeader('Content-Type', 'text/html; charset=utf-8');
      response.setHeader('X-Frame-Options', 'DENY');
      if (request.headers.host === 'meet.google.com' && dest === 'iframe') { response.statusCode = 403; response.end('<main data-testid="marker">403</main>'); return; }
      response.end(`<main data-testid="marker">${request.headers.host} ${dest}</main>`);
    });
    try { await use(fixture.context); } finally { await fixture.close(); }
  },
});

test('R-104 Meet の枠の要求は通常のページとして送り、ほかの Google のサイトは変えない', async ({ split }) => {
  await openUrl(split, 0, 'https://meet.google.com/abc-defg-hij');
  await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('meet.google.com document');
  await openUrl(split, 1, 'https://mail.google.com/');
  await expect(pane(split, 1).frameLocator('iframe').getByTestId('marker')).toHaveText('mail.google.com iframe');
});

test('R-104 普通のタブに埋め込んだ Meet の要求は書き換えない', async ({ split, context }) => {
  await openUrl(split, 0, 'https://meet.google.com/abc-defg-hij');
  await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('meet.google.com document');
  const page = await context.newPage();
  const status = new Promise<number>(resolve => page.on('response', response => { if (response.url().startsWith('https://meet.google.com/')) resolve(response.status()); }));
  await page.goto('https://mail.google.com/');
  await page.evaluate(() => { const frame = document.createElement('iframe'); frame.src = 'https://meet.google.com/abc-defg-hij'; document.body.append(frame); });
  expect(await status).toBe(403);
});
