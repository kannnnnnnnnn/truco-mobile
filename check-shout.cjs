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
      await p.locator("header select").selectOption(lang);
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
      const keys = await p.evaluate(async () => {
        await loadTake("2-0");
        return [0,1,2,3].map(seat=>{
          voice(0,seat);
          return [previous.get(seat+":0"),source.playbackRate.value,takeKey(shoutTakes(seat,1)[0])];
        });
      });
      for(const [seat,[key,speed,next]] of keys.entries()){
        assert(seat===2?key==="pt/2-0":key.startsWith("pt/shout-"+seat+"-"));
        assert.equal(speed,1);
        assert.equal(next,(lang==="en"?"":lang+"/")+"raise6-"+seat+"-0");
      }
      console.log(k);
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
