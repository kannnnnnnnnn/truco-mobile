const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ hasTouch: true, serviceWorkers: "block" });
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.addInitScript(
      () =>
        (localStorage.trucoTour = JSON.stringify({
          city: 2,
          xp: 189,
          medals: ["first"],
        })),
    );
    for (const [lang, width, height] of [
      ["pt", 320, 568],
      ["en", 390, 844],
      ["zh", 430, 932],
    ]) {
      await p.setViewportSize({ width, height });
      await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5173/");
      await p.locator(".settingsBtn").tap(); await p.locator("dialog select").selectOption(lang); if(await p.locator("dialog[open] .mixrow").count()) await p.locator(".dismiss").tap();
      await p.waitForTimeout(1250);
      assert.equal(await p.locator(".friends span").textContent(), {
        pt: "Jogar com amigos", en: "Play with friends", zh: "好友对战"
      }[lang]);
      assert.equal(await p.locator(".startLabel small").textContent(), {
        pt: "Primeira mão guiada", en: "Solo vs bots", zh: "单人对战电脑"
      }[lang]);
      await p.screenshot({ path: "home-" + lang + ".png" });
      await p.locator("header .circle:not(.settingsBtn)").tap();
      assert(await p.locator(".audioNote").isVisible());
      await p.locator(".friends").tap();
      await p.waitForSelector("dialog[open]");
      await p.evaluate(() => {
        modal.close();
        localStorage.trucoTutorial = "done";
      });
      console.log(lang, "passed");
    }
  } finally {
    await b.close();
  }
})();
