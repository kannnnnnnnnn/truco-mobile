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
    await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5191/");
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
          [0, 1, 3].every((p) => shoutTakes(p).every((i) => clips[takeKey(i)])),
      );
      await p.evaluate((p) => {
        ask(p);
        clearTimeout(timer);
      }, id);
      await p.waitForTimeout(390);
      await p.screenshot({ path: "shout-" + lang + ".png" });
      const k = await p.evaluate((p) => previous.get(p + ":0"), id);
      assert(k.startsWith("pt/shout-" + id));
      for (let tier = 0; tier <= 3; tier++) {
        const keys = await p.evaluate(async tier => {
          const seats = [0,1,2,3];
          await Promise.all(seats.flatMap(seat => seat === 2 ? ["2-"+tier] : shoutTakes(seat,tier)).map(loadTake));
          return seats.map(seat => {
            voice(tier,seat);
            const key = previous.get(seat+":"+tier);
            return [key,source.playbackRate.value,source.buffer === clips[key]];
          });
        }, tier);
        for (const [seat,[key,speed,played]] of keys.entries()) {
          const prefix = tier ? "raise"+(tier+1)*3 : "shout";
          assert(seat===2 ? key==="pt/2-"+tier : key.startsWith("pt/"+prefix+"-"+seat+"-"));
          assert.equal(speed,1);
          assert(played);
        }
      }
      assert.equal(await p.evaluate(()=>takeKey("bia-1")), (lang==="en"?"":lang+"/")+"bia-1");
      console.log(lang,"all 16 stake calls passed");
      if (id) await p.locator(".actions .gold").tap();
      await p.evaluate(() => {
        clearTimeout(timer);
        home();
      });
    }
  } finally {
    await b.close();
  }
})();
