import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe('Break the Rules — Dino Game E2E', () => {
  test('verifies all modes, keyboard controls, pause/retry, persistence, viewports, and captures screenshots', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    // 1. Initial ready state at 1440x900
    await expect(page.getByTestId('overlay-ready')).toBeVisible();
    await expect(page.locator('#game-canvas')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-initial-ready.png') });

    // 2. Classic Gameplay: Space to start, Space to jump, verify score advances
    await page.keyboard.press('Space');
    await expect(page.getByTestId('overlay-ready')).toBeHidden();
    await page.waitForTimeout(450);
    await page.keyboard.press('Space'); // Jump
    await page.waitForTimeout(350);

    const scoreText = await page.getByTestId('hud-score').innerText();
    expect(Number(scoreText)).toBeGreaterThan(0);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-classic-gameplay.png') });

    // 3. Pause & Resume via Escape
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('overlay-paused')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('overlay-paused')).toBeHidden();

    // 4. Let dino collide to verify Game Over & Retry
    await expect(page.getByTestId('overlay-gameover')).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-game-over.png') });

    await page.keyboard.press('KeyR');
    await expect(page.getByTestId('overlay-gameover')).toBeHidden();

    // 5. Enhanced Gameplay: 3 HP, Weapon [X], pickups
    await page.getByRole('button', { name: 'ENHANCED' }).click();
    await expect(page.getByTestId('overlay-ready')).toBeVisible();
    await expect(page.locator('#hud')).toContainText('HP (3/3)');
    await expect(page.locator('#hud')).toContainText('WEAPON READY [X]');
    await page.keyboard.press('Space');
    await page.waitForTimeout(300);
    await page.keyboard.press('KeyX'); // Fire projectile
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-enhanced-gameplay.png') });

    // 6. Mission 01: Impossible Jump
    await page.getByRole('button', { name: 'MISSION' }).click();
    await page.getByRole('button', { name: 'M01' }).click();
    await expect(page.getByTestId('mission-hint')).toBeVisible();
    await page.keyboard.press('Space');
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-mission-01.png') });

    // 7. Moon World
    await page.getByRole('button', { name: 'CLASSIC' }).click();
    await page.getByRole('button', { name: 'MOON' }).click();
    await expect(page.locator('#hud')).toContainText('MOON');
    await page.keyboard.press('Space');
    await page.waitForTimeout(300);
    await page.keyboard.press('Space');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-moon-world.png') });

    // 8. Sandbox Mode + Seed
    await page.getByRole('button', { name: 'SANDBOX' }).click();
    await page.locator('#sb-seed').fill('e2e-seed-99');
    await page.getByRole('button', { name: 'APPLY' }).click();
    await page.keyboard.press('Space');
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-sandbox.png') });

    // 9. Mute persistence across reload
    await page.locator('#pref-mute').click();
    await expect(page.locator('#pref-mute')).toHaveText('MUTED');
    await page.reload();
    await expect(page.locator('#pref-mute')).toHaveText('MUTED');

    // 10. Desktop viewport resize checks (1280x720 and 1920x1080)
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
