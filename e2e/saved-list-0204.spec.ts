import { test, expect, createNewView, openSessions, openUrl, pane, site } from './fixtures';
import type { Page } from '@playwright/test';

const rowsOf = (split: Page) => split.getByRole('complementary', { name: 'セッション' }).locator('.view-choice');
async function openListOf(split: Page, row: ReturnType<typeof rowsOf>) {
  await row.click({ button: 'right' });
  await split.getByRole('menu', { name: 'ビューの操作' }).getByRole('menuitem', { name: '一覧' }).click();
  return split.getByRole('dialog', { name: 'タブ一覧' });
}

test('R-100 開いていないビューの一覧から枠を閉じる・空にするができ、保存内容に反映する', async ({ split }) => {
  await openSessions(split);
  await openUrl(split, 0, site('a', '/plain?home'));
  await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('plain');
  await split.getByRole('complementary', { name: 'セッション' }).getByRole('button', { name: '新しいビュー', exact: true }).click();
  await expect(split).toHaveTitle(/ビュー 2 - Split12/);
  const id = new URL(split.url()).searchParams.get('view')!;
  await openUrl(split, 0, site('a', '/plain?saved-0'));
  await openUrl(split, 1, site('b', '/page2?saved-1'));
  await expect(pane(split, 1).frameLocator('iframe').getByTestId('marker')).toHaveText('page2');
  await rowsOf(split).first().dblclick();
  await expect(split).toHaveTitle(/ビュー 1 - Split12/);
  const dialog = await openListOf(split, rowsOf(split).filter({ hasText: 'ビュー 2' }));
  await expect(dialog.getByRole('listitem')).toHaveCount(4);
  await dialog.getByRole('button', { name: 'タブ 2 を空にする' }).click();
  await expect(dialog.getByRole('listitem').nth(1)).toContainText('空のタブ');
  await dialog.getByRole('button', { name: 'タブ 4 を閉じる' }).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(3);
  const saved = await split.evaluate(async id => (await chrome.storage.local.get(`workspace:${id}`))[`workspace:${id}`] as { count: number; panes: Array<{ url: string }> }, id);
  expect(saved.count).toBe(3);
  expect(saved.panes[0]!.url).toContain('saved-0');
  expect(saved.panes[1]!.url).toBe('');
  await dialog.getByRole('button', { name: '一覧を閉じる' }).click();
  // The view keeps its remaining page, so it stays listed and opens with 3 panes.
  await rowsOf(split).filter({ hasText: 'ビュー 2' }).dblclick();
  await expect(split.getByRole('spinbutton', { name: '表示数', exact: true })).toHaveValue('3');
  await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('plain');
});

test('R-100 別のウィンドウで開いているビューの一覧では閉じる・空にするを無効にし案内を出す', async ({ split, context }) => {
  await openSessions(split);
  const opened = context.waitForEvent('page');
  await createNewView(split);
  const other = await opened;
  await openUrl(other, 0, site('b', '/page2?open-elsewhere'));
  await expect(pane(other, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('page2');
  const dialog = await openListOf(split, rowsOf(split).nth(1));
  await expect(dialog).toContainText('別のウィンドウで開いている');
  await expect(dialog.getByRole('button', { name: 'タブ 1 を閉じる' })).toBeDisabled();
  await expect(dialog.getByRole('button', { name: 'タブ 1 を空にする' })).toBeDisabled();
});
