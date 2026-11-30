import { test, expect, pane, openUrl, site } from './fixtures';

// R-103: camera, microphone and screen sharing are delegated only to the meeting sites.
test('R-103 枠はカメラ・マイク・画面共有を会議サイトだけに許し、他のサイトには許さない', async ({ split }) => {
  await openUrl(split, 0, site('b', '/plain'));
  await expect(pane(split, 0).frameLocator('iframe').getByTestId('marker')).toHaveText('plain');
  const allow = await pane(split, 0).locator('iframe').getAttribute('allow');
  for (const feature of ['camera', 'microphone', 'display-capture']) {
    expect(allow).toContain(`${feature} https://meet.google.com https://zoom.us https://app.zoom.us`);
  }
  const child = split.frames().find(frame => frame.url().startsWith(site('b', '/plain')))!;
  const policy = await child.evaluate(() => {
    const featurePolicy = (document as Document & { featurePolicy: { allowsFeature(name: string): boolean } }).featurePolicy;
    return Object.fromEntries(['camera', 'microphone', 'display-capture'].map(name => [name, featurePolicy.allowsFeature(name)]));
  });
  expect(policy).toEqual({ camera: false, microphone: false, 'display-capture': false });
});
