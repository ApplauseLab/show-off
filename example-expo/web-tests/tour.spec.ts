import { expect, test, type Page } from '@playwright/test';

async function checkHighlight(page: Page) {
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const target = document.querySelector(
          '[data-testid="guide-scroll"] [role="button"]'
        );
        const backdrop = document.querySelector('path[fill-rule="evenodd"]');
        const hole = backdrop?.getAttribute('d')?.split('Z ')[1];
        if (!hole || !target || !backdrop) return false;
        const path = document.createElementNS(
          'http://www.w3.org/2000/svg',
          'path'
        );
        path.setAttribute('d', hole);
        backdrop.parentNode?.appendChild(path);
        const box = path.getBoundingClientRect();
        path.remove();
        const rect = target.getBoundingClientRect();
        return (
          Math.abs(box.left - rect.left + 6) < 2 &&
          Math.abs(box.top - rect.top + 6) < 2 &&
          Math.abs(box.width - rect.width - 12) < 2 &&
          Math.abs(box.height - rect.height - 12) < 2
        );
      })
    )
    .toBe(true);
}

for (const input of ['keyboard', 'pointer']) {
  test(`reading list by ${input}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('/');
    const start = page.getByRole('button', { name: 'Start web tour' });
    const dialog = page.getByRole('dialog');
    await start.press('Enter');
    await expect(dialog).toHaveAccessibleName(/Your reading list/);
    await expect(dialog).toBeFocused();
    await start.evaluate((button) => button.focus());
    await expect(dialog).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(start).toBeFocused();
    await start.press('Enter');
    await expect(dialog).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByTestId('show-off-next')).toBeFocused();
    await expect(page.getByTestId('show-off-next')).not.toHaveCSS(
      'outline-style',
      'none'
    );
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/details\/42$/);
    await expect(dialog).toHaveAccessibleName(/Save this guide/);
    const save = page.getByRole('button', { name: 'Save for later' });
    await expect(save).toBeInViewport();
    await checkHighlight(page);
    const scroll = page.getByTestId('guide-scroll');
    const before = await scroll.evaluate((el) => el.scrollTop);
    expect(before).toBeGreaterThan(0);
    await scroll.evaluate((el) => {
      el.scrollTop -= 60;
    });
    expect(await scroll.evaluate((el) => el.scrollTop)).toBeLessThan(before);
    await checkHighlight(page);
    await page.setViewportSize({ width: 540, height: 700 });
    await checkHighlight(page);
    if (input === 'keyboard') {
      await page.keyboard.press('Tab');
      await expect(save).toBeFocused();
      await page.keyboard.press('Enter');
    } else {
      await save.click();
    }
    await expect(dialog).toHaveAccessibleName(/Guide saved/);
    await page.getByTestId('show-off-next').click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('Saved to reading list')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Saved to reading list' })
    ).toBeFocused();
    await page.reload();
    await expect(page.getByText('Field guide 42: Day hikes')).toBeVisible();
    expect(errors).toEqual([]);
  });
}
