import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe('Break the Rules Campaign & AI MVP E2E', () => {
  test('verifies fresh no-chat opening, L01 wall reveal, deterministic tool-call rule edit, L01 completion, L02 isolation, Free Play, Free Lab & viewports', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Clear storage for clean fresh opening
    await page.addInitScript(() => {
      localStorage.clear();
    });

    // Deterministic provider fixture for /api/margie/chat
    await page.route('**/api/margie/chat', async (route) => {
      const req = route.request().postDataJSON();
      const stageId = req?.context?.stageId;
      if (stageId === 'L01') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            reply: '已将 jumpPower 调整为 800 px/s，理论跳跃高度提升至 ~178 px，可以越过 115 px 高墙。',
            toolCall: {
              id: 'fixture-tc-l01',
              name: 'apply_game_changes',
              arguments: {
                changes: [{ rule: 'jumpPower', value: 800 }],
                restart: true
              }
            },
            latencyMs: 12
          })
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          reply: 'Fixture ready.',
          toolCall: null,
          latencyMs: 10
        })
      });
    });

    await page.goto('/');

    // 1. Fresh opening: full-width game, NO visible Margie chat panel, TARGET 99,999,999
    await expect(page.getByTestId('overlay-ready')).toBeVisible();
    await expect(page.locator('#margie-panel')).toBeHidden();
    await expect(page.getByTestId('hud-target')).toHaveText('99,999,999');
    await expect(page.getByTestId('hud-score')).toHaveText('0');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-campaign-opening.png') });

    // 2. Start L01, clear warm-up cactus at x=520, and hit physical gate at x=1000
    await page.keyboard.press('Space');
    await expect(page.getByTestId('overlay-ready')).toBeHidden();

    // Wait until dino approaches x=470 then jump over warm-up cactus
    await page.waitForFunction(() => window.__MARGIE_DEBUG__.getState().dino.x >= 455, null, { timeout: 5000 });
    await page.keyboard.press('Space');

    // Wait for L01 wall collision -> Margie reveals!
    await expect(page.getByTestId('margie-wall-reveal')).toBeVisible({ timeout: 6000 });
    await expect(page.locator('#margie-panel')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-wall-reveal.png') });

    // 3. Chat with Margie -> real native tool execution changes jumpPower to 800
    await page.locator('#margie-input').fill('帮我把跳跃高度提高到能跳过这堵墙');
    await page.locator('#margie-send').click();

    await expect(page.locator('.diff-chip')).toContainText('jumpPower: 540 → 800');
    await expect(page.locator('.concept-card')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-first-rule-edit.png') });

    // 4. Play L01 with jumpPower=800 -> clear wall at x=1000 -> earn 99,999,999 in bonus zone
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.__MARGIE_DEBUG__.getState().dino.x >= 455, null, { timeout: 5000 });
    await page.keyboard.press('Space'); // Jump warm-up cactus
    await page.waitForFunction(() => window.__MARGIE_DEBUG__.getState().dino.x >= 870, null, { timeout: 5000 });
    await page.keyboard.press('Space'); // Jump 115px wall
    await page.waitForFunction(() => window.__MARGIE_DEBUG__.getState().dino.x >= 1490, null, { timeout: 5000 });
    await page.keyboard.press('Space'); // Jump bonus zone cactus

    await expect(page.getByTestId('overlay-stage-complete')).toBeVisible({ timeout: 8000 });
    await expect(page.getByTestId('hud-score')).toHaveText('99,999,999');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-l01-complete.png') });

    // 5. Advance to L02 -> verify prior jumpPower=800 did NOT leak
    await page.locator('#ov-next-stage').click();
    await expect(page.getByTestId('hud-stage')).toContainText('2/6');
    const l2Jump = await page.evaluate(() => window.__MARGIE_DEBUG__.getState().rules.jumpPower);
    expect(l2Jump).toBe(540);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-l02-ready.png') });

    // 6. Test Free Play (standalone runner without AI) & Free Lab (all rules unlocked, does not mark L02 complete)
    await page.locator('#mode-free-play').click();
    await expect(page.locator('#margie-panel')).toBeHidden();
    await page.keyboard.press('Space');
    await page.waitForTimeout(300);

    await page.locator('#mode-free-lab').click();
    await expect(page.locator('#margie-panel')).toBeVisible();
    await expect(page.getByTestId('hud-stage')).toHaveText('FREE LAB');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-free-lab.png') });

    // Verify L02 is NOT marked complete in toolbar
    await expect(page.locator('[data-stage="L02"]')).not.toContainText('✓');

    // 7. Verify desktop viewports (1280x720 and 1920x1080)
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
