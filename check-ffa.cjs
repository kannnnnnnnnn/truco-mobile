const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" }),
    url = process.env.TRUCO_URL || "http://127.0.0.1:5191/";
  try {
    const pages = [],
      errors = [];
    async function seat(i, addr) {
      const p = await b.newPage({
        viewport: { width: 320, height: 568 },
        hasTouch: true,
        serviceWorkers: "block",
        locale: ["en-US", "pt-BR", "zh-CN", "en-US"][i],
      });
      pages.push(p);
      p.setDefaultTimeout(18000);
      p.on("pageerror", (e) => {
        console.log("page", e.message);
        errors.push(e);
      });
      p.on("console", (e) => {
        if (e.type() === "warning") console.log(e.text().slice(0, 110));
      });
      await p.goto(addr);
      if (!i) {
        await p.waitForTimeout(450);
        await p.screenshot({ path: "online-home.png" });
        await p.locator(".friends").tap();
      }
      await p.locator("#alias").fill(["Leo", "Nina", "Bao", "Ana"][i]);
      if (i == 2) await p.locator("#side").selectOption("0");
      await p.locator(i ? ".joinrow button" : ".netmenu button.gold").tap();
      await p.waitForSelector(".roomcode");
      return p;
    }
    const p = await seat(0, url),
      addr = p.url();
    for (let i = 1; i < Number(process.env.SEATS || 4); i++)
      await seat(i, addr);
    await p.waitForFunction(
      (n) => online.state.players.filter(Boolean).length === n,
      pages.length,
    );

    const mode = p.locator(".modePick button");
    await mode.last().tap();
    await pages[1].waitForSelector(".squad.each");
    await pages[1].locator(".readytoggle.gold").tap();
    await p.waitForFunction(() => online.state.ready[1]);
    await mode.first().tap();
    await p.waitForFunction(() => !online.state.ffa && !online.state.ready[1]);
    await mode.last().tap();
    for (const q of pages) await q.waitForSelector(".squad.each");
    await p.waitForTimeout(500);
    await p.screenshot({ path: "ffa-lobby.png" });
    for (const q of pages.slice(1)) await q.locator(".readytoggle.gold").tap();
    await p.locator(".startroom").tap();
    await p.waitForSelector(".matchintro");
    await p.waitForTimeout(550);
    await p.screenshot({ path: "ffa-intro.png" });
    await p.waitForFunction(() => online.state.phase === "turn");
    await p.screenshot({ path: "ffa-table.png" });
    await p.locator(".actions .gold").tap();
    for (const [i, q] of pages.entries()) {
      if (!i) continue;
      await q.waitForFunction(() => online.state.legal.includes("accept"));
      await q.locator(i === 1 ? ".actions .danger" : ".actions .gold").tap();
    }
    for (const q of [p, pages[2], pages[3]]) {
      await q.waitForFunction(() => online.state.legal.includes("card"));
      await q.locator(".hand button").first().tap();
    }
    await p.waitForFunction(() => online.state.tricks.length === 1);
    const lastSeat = pages[3];
    await lastSeat.waitForSelector(".pile .revealing .reverse", {timeout:1800});
    assert.equal(await lastSeat.locator(".pile .win").count(),0);
    await lastSeat.waitForSelector(".pile .revealing",{state:"detached",timeout:1800});
    await lastSeat.waitForSelector(".pile .win",{timeout:1000});
    await pages[1].screenshot({ path: "ffa-fold.png" });
    console.log("FFA 4 browsers OK");
    for (const q of pages) {
      await q.evaluate(() => online.send("leave"));
      await q.waitForSelector(".friends");
    }
    assert.equal(errors.length, 0);
  } finally {
    await b.close();
  }
})();
