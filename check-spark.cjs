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
    await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5176/");
    await p.locator(".play").tap();
    await p.waitForSelector(".decisionTimer");
    await p.waitForTimeout(1200);
    await p.evaluate(() => {
      clearTimeout(timer);
      vira = 20;
      played = [
        { p: 0, c: 13 },
        { p: 1, c: 29 },
        { p: 2, c: 27 },
        { p: 3, c: 0 },
      ];
      $(".pile").innerHTML = played.map((a) => card(a.c, "c" + a.p)).join("");
      resolveTrick();
      clearTimeout(timer);
      for (const a of document.getAnimations()) {
        a.pause();
        if (a.currentTime < 200) a.currentTime = 205;
      }
    });
    assert((await p.locator(".pile .win .goldStar").count()) >= 2);
    assert((await p.locator(".your-seat .goldStar").count()) >= 2);
    await p.screenshot({ path: "spark-win.png" });
    await p.waitForTimeout(810);
    assert.equal(await p.locator(".winDust").count(), 0);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.evaluate(() => seatReaction("cheer"));
    assert.equal(await p.locator(".winDust").count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
