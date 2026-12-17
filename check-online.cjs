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
    await p.locator(".clubtools button").first().tap();
    await p.locator(".choices").first().locator("button").last().tap();
    await p.screenshot({ path: "club-look.png" });
    await p.locator(".wardrobe .gold").tap();
    await p.waitForSelector('.seatcard[data-seat="0"] .costume3');

    await p.locator('.seatcard[data-seat="1"]').tap();
    await pages[1].waitForSelector(".swapInvite[open]");
    await pages[1].waitForTimeout(650);
    await pages[1].screenshot({ path: "swap-preview.png" });
    const guest = pages[1];
    await guest.evaluate(() => {
      window.notes = [];
      const create = ctx.createOscillator.bind(ctx);
      ctx.createOscillator = () => {
        const node = create();
        notes.push(node);
        return node;
      };
    });
    const readNotes = () =>
      guest.evaluate(() =>
        notes
          .splice(0)
          .map((n) => Math.round(n.frequency.value))
          .filter((_, i) => i % 3 === 0),
      );
    await guest.locator(".swapInvite .secondary").tap();
    assert.deepEqual(await readNotes(), [440, 330]);
    await p.waitForSelector(".readytoggle,.clubtools button");
    assert.equal(await p.evaluate(() => online.state.me), 0);
    for (const i of [1, 0]) {
      await p.locator('.seatcard[data-seat="' + i + '"]').tap();
      if (!i)
        await guest.evaluate(() => {
          sound = false;
        });
      await guest.locator(".swapInvite .gold").tap();
      assert.deepEqual(await readNotes(), i ? [659, 988] : []);
      await guest.evaluate(() => {
        sound = true;
      });
      await p.waitForFunction((i) => online.state.me === i, i);
    }
    assert.equal(await p.locator(".readytoggle").count(), 0);
    for (const q of pages.slice(1)) await q.locator(".readytoggle.gold").tap();
    await p.waitForSelector(".startroom");
    await p.screenshot({ path: "online-lobby.png" });
    await p.locator(".startroom").tap();
    await p.waitForSelector(".matchintro");
    await p.waitForTimeout(600);
    await p.screenshot({ path: "club-intro.png" });
    let until = (q, phase) =>
      q.waitForFunction((x) => online.state?.phase === x, phase);
    await until(p, "turn");
    await p.locator(".openEmotes").tap();
    await p.locator(".reactbtn").nth(1).tap();
    await pages[1].waitForSelector(".reactionBubble");
    await p.screenshot({ path: "online-table.png" });
    await p.locator(".actions .gold").tap();
    await until(pages[1], "offer");
    await pages[1].locator(".actions .gold").tap();
    await p.waitForFunction(
      () => online.state.phase === "turn" && online.state.stake === 3,
    );
    await p.locator(".hand button").first().tap();
    await pages[1].waitForFunction(() => online.state.turn === 1);
    await pages[1].reload();
    await pages[1].waitForSelector("#alias");
    await pages[1].locator(".netmenu button.gold").first().tap();
    await pages[1].waitForFunction(() => online.state?.legal.includes("card"));
    await pages[1].locator(".hand button").first().tap();
    for (const q of pages.slice(2)) {
      await q.waitForFunction(() => online.state?.legal.includes("card"));
      await q.locator(".hand button").first().tap();
    }
    await p.waitForFunction(() => online.state.tricks.length === 1);
    const lastSeat = pages[3];
    await lastSeat.waitForSelector(".pile .revealing .reverse", {timeout:1800});
    assert.equal(await lastSeat.locator(".pile .win").count(),0);
    await lastSeat.waitForSelector(".pile .revealing",{state:"detached",timeout:1800});
    await lastSeat.waitForSelector(".pile .win",{timeout:1000});
    console.log("Table, raise, reconnect and trick OK", pages.length);
    for (const q of pages) {
      await q.evaluate(() => online.send("leave"));
      await q.waitForSelector(".friends");
    }
    assert.equal(errors.length, 0);
  } finally {
    await b.close();
  }
})();
