const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      serviceWorkers: "block",
    });
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.addInitScript(() => {
      localStorage.trucoTutorial = "done";
      Object.defineProperty(navigator, "vibrate", { value: () => true });
    });
    await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5191/");
    for (const lang of ["en", "zh", "pt"]) {
      await p.emulateMedia({
        reducedMotion: lang === "zh" ? "reduce" : "no-preference",
      });
      await p.locator(".settingsBtn").tap(); await p.locator("dialog select").selectOption(lang); if(await p.locator("dialog[open] .mixrow").count()) await p.locator(".dismiss").tap();
      await p.locator(".play").tap();
      await p.waitForFunction(() => wait);
      await p.evaluate(() => {
        clearTimeout(timer);
        score = [11, 8];
        stake = 1;
        tricks = [0, 0];
        played = [
          { p: 0, c: 39 },
          { p: 1, c: 0 },
          { p: 2, c: 8 },
          { p: 3, c: 12 },
        ];
        vira = 16;
        offer = null;
        finishFX.remember(played, played[0]);
        if (
          finishFX
            .recap({ score: [12, 8], last: { team: 0, reason: "fold" } })
            .includes("<details")
        )
          throw Error("fold replay");
        end(0);
      });
      await p.locator(".spotlight summary").tap();
      assert.equal(await p.locator(".recards>div").count(), 4);
      assert.equal(await p.locator(".recards .acePlay").count(), 1);
      await p.waitForTimeout(1000);
      await p.screenshot({ path: "finish-" + lang + ".png" });
      assert(
        await p
          .locator("dialog")
          .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
      );
      await p.evaluate(() => {
        modal.close();
        home();
      });
      console.log(lang, "replay passed");
    }
    await p.evaluate(() => mixerPanel());
    await p.locator(".buzzOption").tap();
    assert.equal(await p.evaluate(() => localStorage.trucoBuzz), "off");
  } finally {
    await b.close();
  }
})();
