const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.addInitScript(() => (localStorage.trucoTutorial = "done"));
    for (const lang of ["pt", "zh", "en"]) {
      await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5173/");
      await p.locator(".settingsBtn").tap();
      await p.locator("dialog select").selectOption(lang);
      if (await p.locator("dialog[open] .mixrow").count())
        await p.locator(".dismiss").tap();
      async function centered() {
        assert(
          await p.locator("dialog[open] > h2").evaluate((h) => {
            const d = h.parentElement.getBoundingClientRect();
            const r = document.createRange();
            r.selectNodeContents(h.lastChild);
            const t = r.getBoundingClientRect();
            const x = h.parentElement
              .querySelector(".dismiss")
              ?.getBoundingClientRect();
            return (
              Math.abs(t.left + t.right - d.left - d.right) < 3 &&
              (!x || t.right < x.left)
            );
          }),
          lang + " title alignment",
        );
      }
      async function close(id) {
        await centered();
        const x = p.locator("dialog[open] > .dismiss");
        await x.waitFor({ timeout: 4000 });
        assert.equal(await x.count(), 1);
        const r = await x.boundingBox();
        assert(
          r.width >= 44 && r.height >= 44 && r.x + r.width <= 320 && r.y >= 0,
        );
        assert(
          await x.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x + 22, r.y + 22));
          }),
        );
        if (lang === "pt")
          await p.screenshot({ path: "dismiss-" + id + ".png" });
        await x.tap();
      }
      for (const [sel, id] of [
        ["footer button:first-child", "guide"],
        ["footer button:last-child", "stats"],
        [".passport", "tour"],
        [".friends", "friends"],
      ]) {
        await p.locator(sel).tap();
        await close(id);
        await p.waitForSelector("dialog[open]", {
          state: "hidden",
          timeout: 2000,
        });
      }
      await p.locator(".play").tap();
      await p.waitForFunction(() => wait);
      await p.locator(".score button").first().tap();
      await p.locator("dialog button[onclick='mixerPanel()']").tap();
      await close("audio");
      await centered();
      assert.equal(await p.locator("dialog .dismiss").count(), 0);
      assert.equal(
        await p.locator(".resumeGame").innerText(),
        { en: "Resume", zh: "继续游戏", pt: "Continuar" }[lang],
      );
      await p.screenshot({ path: "pause-" + lang + ".png" });
      const fill = () => p.locator(".resumeGame").evaluate(el => getComputedStyle(el).backgroundImage);
      const gold = await fill();
      assert(gold.includes("255, 197, 46"));
      await p.locator("dialog button[onclick='quit()']").tap();
      await centered();
      assert.equal(await fill(), gold);
      await p.screenshot({path: "forfeit-" + lang + ".png"});
      await p.locator(".resumeGame").tap();
      assert(await p.evaluate(() => !modal.open && wait));
      console.log(lang, "dismissals passed");
    }
  } finally {
    await b.close();
  }
})();
