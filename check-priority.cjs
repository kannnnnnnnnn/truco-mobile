const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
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
    await p.addInitScript(() => (localStorage.trucoTutorial = "done"));
    await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5173/");
    for (const lang of ["pt", "en", "zh"]) {
      await p.locator(".settingsBtn").tap(); await p.locator("dialog select").selectOption(lang); if(await p.locator("dialog[open] .mixrow").count()) await p.locator(".dismiss").tap();
      await p.locator(".play").tap();
      await p.waitForFunction(() => wait);
      await p.screenshot({ path: "priority-turn-" + lang + ".png" });
      for (const val of [1, 3, 6, 9]) {
        await p.evaluate((val) => {
          clearTimeout(timer);
          offer = null;
          stake = val;
          ask(1);
          clearTimeout(timer);
        }, val);
        await p.waitForSelector(".actions .positive");
        await p.waitForSelector(".raise-scene", { state: "detached" });
        const styles = await p
          .locator(".actions button")
          .evaluateAll((els) =>
            els.map((el) => [
              el.className,
              el.scrollWidth - el.clientWidth,
              getComputedStyle(el).backgroundImage,
              el.offsetHeight,
            ]),
          );
        assert(
          styles.every((s) => s[1] <= 1 && s[2] !== "none"),
          JSON.stringify(styles),
        );
        if (val < 9)
          assert(styles[2][0].includes("bet" + (val === 1 ? 6 : val + 6)));
        if (val === 6)
          await p.screenshot({ path: "priority-offer-" + lang + ".png" });
      }
      await p.evaluate(() => {
        clearTimeout(timer);
        home();
      });
      console.log(lang, "passed");
    }
  } finally {
    await b.close();
  }
})();
