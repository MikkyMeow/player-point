import { expect, test } from "@playwright/test";

test("administrator can sign in", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Логин").fill("crush");
  await page.getByLabel("Пароль").fill("ebash");
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByRole("heading", { name: "Репетиции" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

test("project, audio, section and public link flow", async ({ page }, testInfo) => {
  await page.goto("/login");
  await page.getByLabel("Логин").fill("crush");
  await page.getByLabel("Пароль").fill("ebash");
  await page.getByRole("button", { name: "Войти" }).click();

  const title = `E2E ${testInfo.project.name} ${Date.now()}`;
  await page.getByRole("link", { name: "Новый проект" }).click();
  await page.getByLabel("Название").fill(title);
  await page.getByRole("button", { name: "Создать проект" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({
    name: "test.wav",
    mimeType: "audio/wav",
    buffer: createWav(2),
  });
  await expect(page.getByText("Аудио загружено")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Разметка трека" })).toBeVisible();
  await page.getByRole("button", { name: "Воспроизвести" }).click();
  await expect
    .poll(() => page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Пауза" }).click();

  page.once("dialog", async (dialog) => dialog.accept("Вступление"));
  await page.getByRole("button", { name: /Добавить точку/ }).click();
  await expect(page.getByText("Вступление", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Настройки точки Вступление" }).click();
  const pointDialog = page.getByRole("dialog", { name: "Настройки точки" });
  await expect(pointDialog).toBeVisible();
  await pointDialog.getByRole("button", { name: "+0.01" }).click();
  await expect.poll(() => page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.paused)).toBe(false);
  await pointDialog.getByRole("button", { name: "+0.1" }).click();
  const previewTime = Number(await pointDialog.getByLabel("Точное время начала, секунды").inputValue());
  await expect
    .poll(() => page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBeGreaterThanOrEqual(previewTime);
  await page.waitForTimeout(3_100);
  await expect.poll(() => page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.paused)).toBe(true);
  await expect.poll(() => page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.volume)).toBe(1);
  await pointDialog.getByRole("button", { name: "Проверить начало" }).click();
  await expect.poll(() => page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.paused)).toBe(false);
  await pointDialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByText("Точка сохранена")).toBeVisible();
  await page.getByRole("button", { name: "Играть с Вступление" }).click();
  await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();
  await expect
    .poll(() => page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBeGreaterThan(previewTime + 0.1);
  await page.getByRole("button", { name: "Пауза" }).click();
  const finishButton = page.getByRole("button", { name: "Сохранить конечную точку" });
  await expect(finishButton).toBeEnabled();
  await finishButton.click();
  const finishDialog = page.getByRole("dialog", { name: "Выберите начальную точку" });
  await expect(finishDialog).toBeVisible();
  await finishDialog.getByRole("button", { name: /Вступление/ }).click();
  await expect(page.getByText("Конечная точка привязана")).toBeVisible();
  await page.getByRole("button", { name: "Луп Вступление" }).click();
  await expect(page.getByRole("button", { name: "Пауза Вступление" })).toBeVisible();
  await expect.poll(() => page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.paused)).toBe(false);
  await page.getByRole("button", { name: "Пауза Вступление" }).click();
  await expect.poll(() => page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.paused)).toBe(true);
  await page.locator('input[type="file"]').setInputFiles({
    name: "replacement.wav",
    mimeType: "audio/wav",
    buffer: createWav(2),
  });
  const replaceDialog = page.getByRole("dialog", { name: "Что сделать с точками?" });
  await expect(replaceDialog).toBeVisible();
  await expect(replaceDialog.getByText(/могут не совпасть с новым аудио/)).toBeVisible();
  await replaceDialog.getByRole("button", { name: "Отмена" }).click();

  await page.getByRole("button", { name: "Создать публичную ссылку" }).click();
  const sharePath = await page.locator("input[readonly]").inputValue();
  expect(sharePath).toMatch(/^\/s\/[A-Za-z0-9_-]{40,}$/);
  await page.goto(sharePath);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("Вступление", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Играть", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Повтор" })).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

function createWav(seconds: number) {
  const sampleRate = 8_000;
  const samples = sampleRate * seconds;
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples * 2, 40);
  return buffer;
}
