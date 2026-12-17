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
    for (const [lang, id] of [
      ["en", 0],
      ["pt", 1],
      ["zh", 3],
    ]) {
      await p.locator(".settingsBtn").tap(); await p.locator("dialog select").selectOption(lang); if(await p.locator("dialog[open] .mixrow").count()) await p.locator(".dismiss").tap();
      await p.locator(".play").tap();
      await p.waitForFunction(
        () =>
          wait &&
          [1, 2, 3].every((i) =>
            [0, 1, 3].every((p) => clips[takeKey(shoutTakes(p, i)[0])]),
          ),
        null,
        { timeout: 8000 },
      );
      for (let i = 1; i <= 3; i++) {
        await p.evaluate(
          ({ i, id }) => {
            clearTimeout(timer);
            stake = amounts[i];
            offer = null;
            wait = true;
            ask(id);
            clearTimeout(timer);
          },
          { i, id },
        );
        await p.waitForTimeout(420);
        await p.screenshot({ path: "raise-" + lang + i + ".png" });
        const key = await p.evaluate(
          ({ i, id }) => previous.get(id + ":" + i),
          { i, id },
        );
        console.log(key, await p.locator(".raise-scene b").first().innerText());
        assert(key.includes("raise" + 3 * (i + 1) + "-" + id + "-"));
        if (id) await p.locator(".actions .gold").tap({ timeout: 1800 });
      }
      await p.evaluate(() => {
        clearTimeout(timer);
        home();
      });
    }
  } finally {
    await b.close();
  }
})();
