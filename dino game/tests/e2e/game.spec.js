import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe('Break the Rules — Unified Single-Mode E2E', () => {
  test('verifies unified rich gameplay, keyboard controls, pause/retry, moon world, seed, mute persistence, and viewports', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    // 1. Initial ready state at 1440x900
    await expect(page.getByTestId('overlay-ready')).toBeVisible();
    await expect(page.locator('#hud')).toContainText('HP (3/3)');
    await expect(page.locator('#hud')).toContainText('WEAPON READY [X]');
    await expect(page.locator('#hud')).toContainText('01 THE BEGINNING');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-initial-ready.png') });

    // 2. Start unified run, jump, duck, and fire ranged attack [X]
    await page.keyboard.press('Space');
    await expect(page.getByTestId('overlay-ready')).toBeHidden();
    await page.waitForTimeout(350);
    await page.keyboard.press('Space'); // Jump
    await page.waitForTimeout(250);
    await page.keyboard.press('KeyX'); // Shoot
    await page.waitForTimeout(350);

    const scoreText = await page.getByTestId('hud-score').innerText();
    expect(Number(scoreText)).toBeGreaterThan(0);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-unified-gameplay.png') });

    // 3. Pause & Resume via Escape
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('overlay-paused')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('overlay-paused')).toBeHidden();

    // 4. Restart via R
    await page.keyboard.press('KeyR');
    await expect(page.getByTestId('overlay-ready')).toBeHidden();

    // 5. Switch to Moon World
    await page.getByRole('button', { name: 'MOON' }).click();
    await expect(page.locator('#hud')).toContainText('MOON');
    await page.keyboard.press('Space');
    await page.waitForTimeout(300);
    await page.keyboard.press('Space');
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-moon-world.png') });

    // 6. Apply Seed & Mute Persistence
    await page.locator('#sb-seed').fill('unified-seed-77');
    await page.getByRole('button', { name: 'APPLY SEED' }).click();
    await page.locator('#pref-mute').click();
    await expect(page.locator('#pref-mute')).toHaveText('MUTED');
    await page.reload();
    await expect(page.locator('#pref-mute')).toHaveText('MUTED');

    // 7. Desktop viewport checks (1280x720 and 1920x1080)
    for (const vp of [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(100);
      const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(hasOverflow).toBe(false);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
