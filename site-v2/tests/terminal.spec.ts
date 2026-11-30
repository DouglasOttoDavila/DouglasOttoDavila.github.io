import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { setup } from './terminal-fixture';
import { labAccess, overviewDocuments, systemRoutes } from '../src/data/portfolio';

const routes = [
  ...overviewDocuments.map(item => item.href),
  ...readdirSync(new URL('../src/content/projects/', import.meta.url))
    .filter(file => /\.mdx?$/.test(file)).map(file => '/work/' + file.replace(/\.mdx?$/, '')),
  ...Object.keys(labAccess).map(route => route.endsWith('/entity') ? route + '?entity=missing' : route),
  ...systemRoutes
];

test('version persists through client navigation, reload and return to Studio', async ({ page }) => {
  await setup(page, { signedIn: false });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'terminal');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  await expect(page.locator('.terminal-explorer')).toBeVisible();
  await page.locator('.terminal-explorer').getByRole('link', { name: 'Work', exact: true }).click();
  await expect(page).toHaveURL(/\/work\/?$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'terminal');
  await expect(page.locator('.terminal-explorer [aria-current]')).toHaveText('work/');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'terminal');
  await page.getByRole('button', { name: 'Studio', exact: true }).click();
  await expect(page.locator('.terminal-explorer')).toBeHidden();
  await expect(page.locator('.site-nav [data-work-nav]')).toHaveAttribute('href', '/#work');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('portfolio-version'))).toBe('studio');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'studio');
});

for (const width of [320, 390, 768, 1280, 1536]) {
  test(`Terminal routes fit and retain readable content at ${width}px`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: width < 800 ? 844 : 1024 });
    await setup(page, { admin: true });
    await page.addInitScript(() => localStorage.setItem('portfolio-version', 'terminal'));
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('main h1').first()).toBeVisible();
      await expect(page.getByRole('button', { name: /^(Quick Open|Search)$/ })).toBeVisible();
      if (route === '/lab/context-graph') await expect(page.locator('.graph-node').first()).toBeVisible();
      if (route === '/lab/user-story-analyzer') await expect(page.getByLabel('User story and acceptance criteria')).toBeVisible();
      if (route === '/lab/neural-test-signal-classifier') await expect(page.getByLabel('Failure category')).toBeVisible();
      if (route === '/lab') await expect(page.locator('.catalog-access')).toBeVisible();
      if (route === '/login') await expect(page.locator('.access-loading')).toHaveCount(0);
      if (route.includes('entity?')) await expect(page.getByRole('heading', { name: 'Entity not found.' })).toBeVisible();
      if (route === '/settings') await expect(page.getByRole('button', { name: 'Save site settings' })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => ({ viewport: innerWidth, width: document.documentElement.scrollWidth }));
      expect(overflow.width, route).toBeLessThanOrEqual(overflow.viewport + 1);
      if (width === 1536 || width === 390) {
        const name = route === '/' ? 'home' : route.replace(/[^a-z0-9]+/gi, '-');
        await page.screenshot({ path: `test-results/terminal-${width}-${name}.png` });
      }
    }
    expect(errors).toEqual([]);
  });
}

test('switching versions retains analyzer draft, result and execution count', async ({ page }) => {
  const state = await setup(page);
  await page.goto('/lab/user-story-analyzer');
  await page.getByRole('button', { name: 'Use an example' }).click();
  const input = page.getByLabel('User story and acceptance criteria');
  const draft = await input.inputValue();
  const element = await input.elementHandle();
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  await expect(input).toHaveValue(draft);
  expect(await element!.evaluate(el => el.isConnected)).toBe(true);
  await page.getByRole('button', { name: 'Review story · 1 execution' }).click();
  await expect(page.getByText('A reviewed story.')).toBeVisible();
  await page.getByRole('button', { name: 'Studio', exact: true }).click();
  await expect(page.getByText('A reviewed story.')).toBeVisible();
  await expect(input).toHaveValue(draft);
  expect(state.executions).toHaveLength(1);
});

test('graph selection, composer, camera and conversation survive theme switches', async ({ page }) => {
  await setup(page);
  await page.goto('/lab/context-graph');
  const node = page.locator('.graph-node').first();
  await node.focus(); await page.keyboard.press('Enter');
  const record = await page.getByRole('link', { name: 'Open entity record' }).getAttribute('href');
  await page.getByRole('button', { name: 'Ask about this entity' }).click();
  await page.getByLabel('Your question').fill('What depends on this entity?');
  const svg = await page.locator('.graph-stage svg').elementHandle();
  const camera = await page.locator('.graph-stage svg > g').getAttribute('transform');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  expect(await svg!.evaluate(el => el.isConnected)).toBe(true);
  await expect(page.locator('.graph-stage svg > g')).toHaveAttribute('transform', camera!);
  await expect(page.getByLabel('Your question')).toHaveValue('What depends on this entity?');
  await page.getByRole('button', { name: 'Ask assistant · 1 execution' }).click();
  await expect(page.getByText('Inspect the requirement and its related tests.')).toBeVisible();
  await page.getByRole('button', { name: 'Studio', exact: true }).click();
  await expect(page.getByText('Inspect the requirement and its related tests.')).toBeVisible();
  await page.getByRole('complementary', { name: 'Graph inspector' }).getByRole('button', { name: 'Details', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Open entity record' })).toHaveAttribute('href', record!);
});

test('unsaved settings and writing filter survive version changes', async ({ page }) => {
  await setup(page, { admin: true });
  await page.goto('/settings');
  await page.getByLabel('Daily executions across all users').fill('12');
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  await expect(page.getByLabel('Daily executions across all users')).toHaveValue('12');
  await page.goto('/writing?topic=quality');
  await expect(page.getByRole('button', { name: 'Quality engineering', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Studio', exact: true }).click();
  await expect(page).toHaveURL(/topic=quality/);
  await expect(page.getByRole('button', { name: 'Quality engineering', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('storage unavailable and reduced motion remain usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error('Storage unavailable'); };
    Storage.prototype.setItem = () => { throw new Error('Storage unavailable'); };
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'terminal');
  const trace = page.getByRole('region', { name: 'Can this order be confirmed?' });
  await trace.getByRole('button', { name: 'Coverage' }).click();
  await expect(trace.locator('#trace-stage-1')).toBeVisible();
  await expect(trace.locator('#trace-stage-1')).toHaveCSS('animation-name', 'none');
  await page.locator('.terminal-explorer').getByRole('link', { name: 'About', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'terminal');
});

for (const width of [390, 1440]) {
  test(`Terminal expanded graph and entity record at ${width}px`, async ({ page }) => {
    await setup(page);
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => localStorage.setItem('portfolio-version', 'terminal'));
    await page.goto('/lab/context-graph');
    await expect(page.locator('.graph-node').first()).toBeVisible();
    await page.getByRole('button', { name: 'Expand workspace', exact: true }).click();
    await page.locator('.graph-node').first().focus();
    await page.keyboard.press('Enter');
    const record = await page.getByRole('link', { name: 'Open entity record' }).getAttribute('href');
    await page.getByRole('button', { name: 'Ask about this entity' }).click();
    await page.getByLabel('Your question').fill('Keep the expanded workspace usable');
    if (width === 390 && await page.getByRole('button', { name: 'Expand panel', exact: true }).isVisible()) await page.getByRole('button', { name: 'Expand panel', exact: true }).click();
    const box = await page.getByRole('button', { name: /Ask assistant.*1 execution/ }).boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(900);
    await page.screenshot({ path: `test-results/terminal-expanded-graph-${width}.png` });
    await page.goto(record!);
    await expect(page.getByRole('heading', { name: 'Alpha Suite', exact: true })).toBeVisible();
    await expect(page.locator('.access-loading')).toHaveCount(0);
    await expect(page.locator('main h1')).toBeVisible();
    await page.screenshot({ path: `test-results/terminal-entity-${width}.png` });
  });
}

test('Terminal sign-in view resolves without an account', async ({ page }) => {
  await setup(page, { signedIn: false });
  await page.addInitScript(() => localStorage.setItem('portfolio-version', 'terminal'));
  await page.goto('/login');
  await expect(page.getByRole('button', { name: /Google/ })).toBeVisible();
  await page.screenshot({ path: 'test-results/terminal-sign-in.png' });
});

test('Quick Open searches skills, supports keyboard navigation, and restores focus', async ({ page }) => {
  await setup(page, { signedIn: false });
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Quick Open', exact: true });
  await trigger.focus();
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Quick Open' });
  const search = dialog.getByRole('searchbox');
  await expect(search).toBeFocused();
  await search.fill('no such portfolio file');
  await expect(dialog.getByText('No matches. Try a project name or skill.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();

  await trigger.click();
  await search.fill('retrieval');
  const result = dialog.getByRole('link', { name: /Enterprise Knowledge Base/ });
  await expect(result).toBeVisible();
  await search.fill('enterprise knowledge base');
  await page.keyboard.press('ArrowDown');
  await expect(result).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/work\/enterprise-knowledge-base\/?$/);
  await expect(page.getByRole('heading', { name: 'Enterprise Knowledge Base' })).toBeVisible();
  await expect(page.locator('body')).not.toHaveAttribute('data-pointer-navigation');
});

test('Explorer and recent documents follow the active URL and allow closing a tab', async ({ page }) => {
  await setup(page, { signedIn: false });
  await page.goto('/');
  const explorer = page.getByRole('complementary', { name: 'Portfolio explorer' });
  const folder = explorer.getByRole('button', { name: 'Work files' });
  const file = explorer.locator('a[href="/work/commerce-release"]');
  await expect(explorer.locator('#folder-Work')).toHaveAttribute('inert', '');
  await expect(folder).toHaveAttribute('aria-expanded', 'false');
  await folder.click();
  await expect(folder).toHaveAttribute('aria-expanded', 'true');
  await file.click();
  await expect(page).toHaveURL(/\/work\/commerce-release\/?$/);
  await expect(file).toHaveAttribute('aria-current', 'page');
  const tabs = page.getByRole('navigation', { name: 'Open documents' });
  await expect(tabs.getByRole('link', { name: 'commerce-release.md' })).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(tabs.getByRole('link', { name: 'overview.md' })).toHaveAttribute('aria-current', 'page');
  await tabs.getByRole('button', { name: 'Close Commerce Release Lab' }).click();
  await expect(tabs.getByRole('link', { name: 'commerce-release.md' })).toHaveCount(0);
  await page.reload();
  await expect(tabs.getByRole('link', { name: 'commerce-release.md' })).toHaveCount(0);
});

test('Mobile Browse restores focus and the sample trace reaches the public Lab', async ({ page }) => {
  await setup(page, { signedIn: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const browse = page.getByRole('button', { name: 'Browse' });
  await browse.click();
  await expect(browse).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('navigation', { name: 'Portfolio files' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(browse).toBeFocused();
  const trace = page.getByRole('region', { name: 'Can this order be confirmed?' });
  await trace.getByRole('button', { name: 'Coverage' }).click();
  await expect(trace.locator('#trace-stage-1')).toContainText('A partially authorized order must remain unconfirmed.');
  await expect(trace.locator('#trace-stage-1')).toBeVisible();
  await trace.getByRole('button', { name: 'Triage' }).click();
  await expect(trace.getByRole('button', { name: 'Triage' })).toHaveAttribute('aria-pressed', 'true');
  await trace.getByRole('link', { name: 'Reproduce it in the public Lab' }).click();
  await expect(page).toHaveURL(/\/lab\/commerce-release\/?$/);
});

test('delivery trace follows the latest selection and honors reduced motion', async ({ page }) => {
  await setup(page, { signedIn: false });
  await page.goto('/');
  const trace = page.getByRole('region', { name: 'Can this order be confirmed?' });
  const triage = trace.getByRole('button', { name: 'Triage' });
  const coverage = trace.getByRole('button', { name: 'Coverage' });
  const position = () => trace.locator('[data-trace-head]').evaluate(el => Number(el.getAttribute('cx')));

  await triage.click();
  await expect.poll(position).toBeGreaterThan(55);
  await coverage.click();
  await expect(coverage).toHaveAttribute('aria-pressed', 'true');
  await expect(trace.locator('#trace-stage-1')).toBeVisible();
  await expect(trace.locator('#trace-stage-2')).toBeHidden();
  await expect.poll(async () => Math.abs((await position()) - 150)).toBeLessThan(0.5);

  await triage.focus();
  await page.keyboard.press('Enter');
  expect(await position()).toBeCloseTo(250, 0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await coverage.click();
  expect(await position()).toBeCloseTo(150, 0);
  await expect(trace.locator('#trace-stage-1')).toHaveCSS('animation-name', 'none');
});

for (const width of [1440, 390]) {
  test('context preview opens and returns as the same object at ' + width + 'px', async ({ page }) => {
    await setup(page, { signedIn: false });
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() => {
      document.addEventListener('astro:before-swap', event => {
        const { viewTransition } = event as Event & { viewTransition: ViewTransition };
        void viewTransition.ready.then(() => {
          const root = document.documentElement;
          const tracked = document.getAnimations().some(animation =>
            animation.effect instanceof KeyframeEffect &&
            animation.effect.pseudoElement === '::view-transition-group(context-preview)'
          );
          if (tracked && root.dataset.contextHandoff) root.dataset.testHandoff = root.dataset.contextHandoff;
        }, () => {});
      });
    });
    await page.goto('/work');
    test.skip(!await page.evaluate(() => !!document.startViewTransition), 'Requires native view transitions');
    const preview = page.getByRole('link', { name: 'Open Operational Context Graph preview' });
    await preview.click();
    await expect(page).toHaveURL(/\/work\/context-graph\/?$/);
    await expect(page.locator('html')).toHaveAttribute('data-test-handoff', 'open');
    await expect(page.locator('[data-context-preview]')).toBeInViewport();
    await page.getByRole('link', { name: 'All work', exact: true }).click();
    await expect(page).toHaveURL(/\/work\/?#context-graph$/);
    await expect(page.locator('html')).toHaveAttribute('data-test-handoff', 'close');
    await expect(preview).toBeInViewport();

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await preview.click();
    await expect(page).toHaveURL(/\/work\/context-graph\/?$/);
    await expect(page.locator('html')).not.toHaveAttribute('data-test-handoff');
    await expect(page.getByRole('heading', { name: 'Operational Context Graph' })).toBeVisible();
  });
}
