import { test, expect, openSessions, openUrl, pane, site } from './fixtures';

test('R-101 「全て開いて削除」は保存済みビューのページを新しいタブに開いてからビューを削除する', async ({ split, context }) => {
  await openSessions(split);
  await openUrl(split, 0, site('a', '/plain?stay'));
  await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('plain');
  const side = split.getByRole('complementary', { name: 'セッション' });
  await side.getByRole('button', { name: '新しいビュー', exact: true }).click();
  await expect(split).toHaveTitle(/ビュー 2 - Split12/);
  const urls = [site('a', '/plain?all-0'), site('b', '/page2?all-1')];
  await openUrl(split, 0, urls[0]!); await openUrl(split, 1, urls[1]!);
  await expect(pane(split, 1).frameLocator('iframe').getByTestId('marker')).toHaveText('page2');
  const rows = side.locator('.view-choice');
  await rows.first().dblclick();
  await expect(split).toHaveTitle(/ビュー 1 - Split12/);
  const before = context.pages().length;
  await rows.filter({ hasText: 'ビュー 2' }).click({ button: 'right' });
  await split.getByRole('menu', { name: 'ビューの操作' }).getByRole('menuitem', { name: '全て開いて削除' }).click();
  const dialog = split.getByRole('dialog', { name: '全て開いて削除' });
  await expect(dialog).toContainText('2 ページ');
  await dialog.getByRole('button', { name: '開いて削除する' }).click();
  await expect(rows).toHaveCount(1);
  await expect.poll(() => context.pages().length).toBe(before + 2);
  const opened = (await split.evaluate(() => chrome.tabs.query({ currentWindow: true }))).map(tab => tab.url);
  for (const url of urls) expect(opened).toContain(url);
  expect(split.url()).toMatch(/split\.html/);
  await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('plain');
});

test('R-101 表示中のビューで「全て開いて削除」すると Split12 のタブも閉じ、ページだけが残る', async ({ split, context }) => {
  await openSessions(split);
  const urls = [site('a', '/plain?self-0'), site('b', '/page2?self-1')];
  await openUrl(split, 0, urls[0]!); await openUrl(split, 1, urls[1]!);
  await expect(pane(split, 1).frameLocator('iframe').getByTestId('marker')).toHaveText('page2');
  const closed = split.waitForEvent('close');
  await split.getByRole('complementary', { name: 'セッション' }).locator('.view-choice').first().click({ button: 'right' });
  await split.getByRole('menu', { name: 'ビューの操作' }).getByRole('menuitem', { name: '全て開いて削除' }).click();
  await split.getByRole('dialog', { name: '全て開いて削除' }).getByRole('button', { name: '開いて削除する' }).click();
  await closed;
  await expect.poll(() => context.pages().filter(page => !page.isClosed() && /^http/.test(page.url())).map(page => page.url()).sort()).toEqual([...urls].sort());
});

test('R-101 別のビューの一覧の見出しにある「削除」「全て開いて削除」はそのビューに効き、Split12 のタブは残る', async ({ split, context }) => {
  await openSessions(split);
  await openUrl(split, 0, site('a', '/plain?keep-here'));
  await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('plain');
  const side = split.getByRole('complementary', { name: 'セッション' }), rows = side.locator('.view-choice');
  for (const number of [2, 3]) {
    await side.getByRole('button', { name: '新しいビュー', exact: true }).click();
    await expect(split).toHaveTitle(new RegExp(`ビュー ${number} - Split12`));
    await openUrl(split, 0, site('b', `/page2?other-${number}`));
    await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('page2');
  }
  await rows.first().dblclick();
  await expect(split).toHaveTitle(/ビュー 1 - Split12/);
  const here = split.url(), before = context.pages().length;
  // 「削除」 from the list of ビュー 2
  await rows.filter({ hasText: 'ビュー 2' }).click({ button: 'right' });
  await split.getByRole('menu', { name: 'ビューの操作' }).getByRole('menuitem', { name: '一覧' }).click();
  const dialog = split.getByRole('dialog', { name: 'タブ一覧' });
  await dialog.getByRole('button', { name: 'ビュー 2を削除' }).click();
  await split.getByRole('dialog', { name: 'ビューを削除' }).getByRole('button', { name: '削除する' }).click();
  await expect(rows).toHaveText([/ビュー 1/, /ビュー 3/]);
  expect(split.url()).toBe(here);
  // 「全て開いて削除」 from the list of ビュー 3
  await rows.filter({ hasText: 'ビュー 3' }).click({ button: 'right' });
  await split.getByRole('menu', { name: 'ビューの操作' }).getByRole('menuitem', { name: '一覧' }).click();
  await dialog.getByRole('button', { name: 'ビュー 3を全て開いて削除' }).click();
  await split.getByRole('dialog', { name: '全て開いて削除' }).getByRole('button', { name: '開いて削除する' }).click();
  await expect(rows).toHaveText([/ビュー 1/]);
  await expect.poll(() => context.pages().length).toBe(before + 1);
  expect(split.isClosed()).toBe(false);
  expect(split.url()).toBe(here);
  await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('plain');
});
