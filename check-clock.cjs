const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      hasTouch: true,
      viewport: { width: 320, height: 568 },
      serviceWorkers: "block",
    });
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.addInitScript(() => {
      localStorage.trucoTutorial = "done";
      localStorage.sound = "off";
    });
    for (const lang of ["en", "zh", "pt"]) {
      await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5176/");
      await p.evaluate((l) => chooseLanguage(l), lang);
      await p.locator(".play").tap();
      await p.waitForSelector(".decisionTimer");
      await p.evaluate(() => {
        const el = $(".decisionTimer");
        el.deadline = Date.now() + 9500;
        el.updateClock();
      });
      const angles = await p.evaluate(async () => {
        const ring = $(".decisionTimer"), values = [];
        for (let i = 0; i < 6; i++) {
          await new Promise(requestAnimationFrame);
          values.push(parseFloat(ring.style.getPropertyValue("--time")));
        }
        return values;
      });
      assert(angles.every((v, i) => !i || v < angles[i - 1]), "continuous countdown");
      await p.waitForTimeout(700);
      await p.screenshot({ path: "clock-" + lang + ".png" });
      await p.locator(".score button").first().tap();
      const left = await p.evaluate(() => $(".decisionTimer").pausedMs);
      assert(left > 0 && left <= 9500);
      await p.locator(".resumeGame").tap();
      assert(
        await p.evaluate(
          (ms) =>
            Math.abs($(".decisionTimer").deadline - Date.now() - ms) < 1100,
          left,
        ),
      );
      await p.evaluate(() => {
        const el = $(".decisionTimer");
        el.deadline = 0;
        el.updateClock();
      });
      assert(await p.evaluate(() => score[1] === 0 && played.length === 1 && power(played[0].c) >= Math.max(...hands[0].map(power))));
      await p.evaluate(() => {
        clearTimeout(timer);
        stake = 3;
        ask(1);
        $(".decisionTimer").deadline = 0;
        $(".decisionTimer").updateClock();
      });
      assert.equal(await p.evaluate(() => score[1]), 3);
      await p.evaluate(() => {
        clearTimeout(timer);
        score = [11, 4];
        stake = 1;
        locked = true;
        blind = false;
        finishDeal();
      });
      await p.waitForTimeout(1700);
      await p.screenshot({ path: "clock-eleven-" + lang + ".png" });
      await p.evaluate(() => {
        const el = $(".decisionTimer");
        el.deadline = 0;
        el.updateClock();
      });
      assert(await p.evaluate(() => score[1] === 5 && !modal.open));
      console.log(lang, "timeout checks passed");
    }
  } finally {
    await b.close();
  }
})();
