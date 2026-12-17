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
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      localStorage.trucoTutorial = "done";
      localStorage.sound = "off";
    });
    for (const [l, width, height] of [
      ["en", 390, 844],
      ["pt", 320, 568],
      ["zh", 360, 640],
    ]) {
      await p.setViewportSize({ width, height });
      await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5176/");
      await p.evaluate((l) => chooseLanguage(l), l);
      await p.locator(".play").tap();
      await p.waitForSelector(".decisionTimer");
      await p.evaluate(() => {
        clearTimeout(timer);
        stake = 12;
        score = [0, 0];
        vira = 28;
        played = [13, 27, 20, 0].map((c, p) => ({ p, c }));
        finishFX.remember(played, played[1]);
        end(1);
      });
      await p.waitForSelector(".loss", { timeout: 5500 });
      await p.waitForTimeout(850);
      await p.screenshot({ path: "defeat-" + l + ".png" });
      assert(
        await p.evaluate(
          () =>
            modal.scrollHeight <= modal.clientHeight + 1 &&
            $(".defeatPortrait").naturalWidth > 0 &&
            !!$(".spotlight details"),
        ),
      );
      console.log(
        l,
        await p.evaluate(() => [
          modal.scrollHeight - modal.clientHeight,
          modal.querySelector("h2").textContent,
          $(".defeatPortrait").naturalWidth,
        ]),
      );
      await p.evaluate(() => {
        modal.close();
        score = [12, 4];
        results(0);
      });
      assert.equal(await p.locator(".defeatPortrait").count(), 0);
      assert.equal(await p.locator(".win-game .champ").count(), 1);
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
