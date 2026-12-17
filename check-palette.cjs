const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    p.on("pageerror", (e) => {
      throw e;
    });
    const session = await p.context().newCDPSession(p);
    await p.addInitScript(() => {
      localStorage.trucoTutorial = "done";
      localStorage.sound = "off";
    });
    await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5173/");
    await p.evaluate(() => document.fonts.ready);
    const shot = (name) => p.screenshot({ path: "palette-" + name + ".png" });
    await shot("home");
    await p.locator(".play").tap();
    await p.waitForFunction(() => wait);
    await p.evaluate(() => {
      clearTimeout(timer);
      score = [11, 9];
      setMood(1);
      tricks = [0, 1, 2];
      display("Your turn", btn("TRUCO!", "ask(0)", "gold wager bet3"));
    });
    await shot("turn");
    await p.evaluate(() => {
      score = [5, 3];
      setMood(6);
      display(
        "Truco!",
        btn("Fold", "fold()", "danger") +
          btn("Accept", "accept()", "gold positive") +
          btn("Raise 9", "ask(0)", "secondary wager bet9"),
      );
    });
    for (const type of [
      "none",
      "achromatopsia",
      "protanopia",
      "deuteranopia",
      "tritanopia",
    ]) {
      await session.send("Emulation.setEmulatedVisionDeficiency", { type });
      await shot(type);
      assert.equal(
        await p
          .locator(".trick-dot")
          .allTextContents()
          .then((v) => v.join("")),
        "✓×=",
      );
    }
    await session.send("Emulation.setEmulatedVisionDeficiency", {
      type: "none",
    });
    await p.addStyleTag({
      content:
        "body::after{content:'';position:fixed;inset:0;background:#ffffff26;z-index:9999;pointer-events:none}",
    });
    await shot("glare");
    console.log("Vision previews and outcome labels passed");
  } finally {
    await browser.close();
  }
})();
