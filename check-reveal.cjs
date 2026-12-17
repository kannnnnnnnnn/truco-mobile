const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      serviceWorkers: "block",
    });
    p.on("pageerror", console.error);
    await p.addInitScript(() => {
      localStorage.trucoTutorial = "done";
      localStorage.sound = "off";
    });
    await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5176/");
    await p.locator(".play").tap();
    await p.waitForSelector(".decisionTimer");
    await p.evaluate(() => {
      clearTimeout(timer);
      stake = 12;
      for (let i = 0; i < 3; i++) {
        play(0);
        clearTimeout(timer);
      }
    });
    await p.waitForTimeout(550);
    await p.evaluate(() => play(0));
    await p.waitForTimeout(340);
    assert.equal(await p.locator(".revealing .reverse").count(), 1);
    await p.screenshot({ path: "last-covered.png" });
    await p.waitForTimeout(190);
    assert.equal(await p.locator(".revealing .reverse").count(), 1);
    await p.waitForTimeout(470);
    await p.screenshot({ path: "last-flip.png" });
    await p.waitForSelector(".pile .win", { timeout: 2200 });
    await p.screenshot({ path: "last-open.png" });
    assert.equal(await p.locator(".revealing").count(), 0);
  } finally {
    await b.close();
  }
})();
