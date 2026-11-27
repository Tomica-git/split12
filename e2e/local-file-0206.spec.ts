import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test, expect, pane, openUrl } from './fixtures';

// R-102: a local HTML file (file:///…) opens in a pane from the open-tab list and from a pasted path.
test.describe('R-102 手元の HTML ファイル', () => {
  let dir = '';
  let file = '';
  test.beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'split12 ファイル-'));
    file = join(dir, 'v7c report.html');
    await writeFile(file, '<!doctype html><meta charset="utf-8"><title>v7c 演出の参照元レポート</title><h1 data-testid="marker">local file</h1>');
  });
  test.afterAll(async () => { await rm(dir, { recursive: true, force: true }); });

  test('R-102 開いているファイルのタブを空の枠の一覧から選んで開ける', async ({ context, split }) => {
    const url = pathToFileURL(file).href;
    const tab = await context.newPage();
    await tab.goto(url);
    await split.bringToFront();
    const pick = pane(split, 0).locator('.tab-pick').filter({ hasText: 'v7c 演出の参照元レポート' });
    await expect(pick).toContainText('ファイル');
    await pick.click();
    await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('local file');
    await expect(pane(split, 0).getByRole('combobox', { name: 'アドレス' })).toHaveValue(url);
    // R-94: the source tab closes once the pane has loaded the page.
    await expect.poll(() => tab.isClosed()).toBe(true);
  });

  test('R-102 アドレス欄に貼ったパスで開き、再読み込み後も残る', async ({ split }) => {
    await openUrl(split, 1, file);
    await expect(pane(split, 1).frameLocator('iframe').getByTestId('marker')).toHaveText('local file');
    await split.reload();
    await expect(pane(split, 1).frameLocator('iframe').getByTestId('marker')).toHaveText('local file');
    await expect(pane(split, 1).getByRole('combobox', { name: 'アドレス' })).toHaveValue(pathToFileURL(file).href);
  });

  test('R-102 S-06 boot ページはファイルへ移り、ネットワーク上のファイル共有には移らない', async ({ context, extensionId }) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/pane-boot.html?to=${encodeURIComponent(pathToFileURL(file).href)}`);
    await expect(page.getByTestId('marker')).toHaveText('local file');
    const share = `chrome-extension://${extensionId}/pane-boot.html?to=${encodeURIComponent('file://server/share/a.html')}`;
    await page.goto(share);
    await expect(page).toHaveURL(share);
  });
});
