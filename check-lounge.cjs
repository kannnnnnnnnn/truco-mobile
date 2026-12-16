const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (let locale of ["pt-BR", "zh-CN", "en-US"]) {
      const p = await b.newPage({
        viewport: { width: 320, height: 568 },
        hasTouch: true,
        serviceWorkers: "block",
        locale,
        permissions: ["clipboard-write", "clipboard-read"],
      });
      p.on("pageerror", (e) => {
        throw e;
      });
      p.setDefaultTimeout(25000);
      await p.goto(process.env.TRUCO_URL || "http://127.0.0.1:5191/");
      await p.locator(".friends").tap();
      await p.locator("#alias").fill("Fernandaaa");
      await p.locator(".netmenu .gold").tap();
      await p.waitForSelector(".roomcode");
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", {
          configurable: true,
          value: async (data) => (window.shared = data.url),
        }),
      );
      await p.locator(".inviteFriends").tap();
      assert.equal(await p.evaluate(() => window.shared), p.url());
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", { value: undefined }),
      );
      await p.locator(".inviteFriends").tap();
      await p.waitForTimeout(2600);
      assert.equal(
        await p.evaluate(() => navigator.clipboard.readText()),
        p.url(),
      );
      assert.equal(await p.locator("#neterror").innerText(), "");
      await p.screenshot({ path: "new-" + locale + ".png" });
      await p.locator(".exitTable").tap();
      await p.waitForTimeout(600);
      await p.screenshot({ path: "confirm-" + locale + ".png" });
      await p.locator(".stay").tap();
      for (const seat of [2, 3, 1, 0]) {
        const target = p.locator(
          '.seatcard[data-seat="' + seat + '"] .seatpic',
        );
        const before = await target.boundingBox();
        await target.tap();
        await p.waitForFunction(
          (i) => online.state.me === i && online.state.host === i,
          seat,
        );
        await p.waitForTimeout(500);
        const after = await p
          .locator(".allies .seatcard:not(.vacant) .seatpic")
          .boundingBox();
        assert(
          Math.abs(before.x - after.x) < 2 && Math.abs(before.y - after.y) < 2,
        );
      }
      await p.locator(".exitTable").tap();
      await p.locator(".confirmExit").tap();
      await p.waitForSelector(".friends");
      await p.locator(".friends").tap();
      await p.locator(".netmenu .gold").tap();
      await p.waitForSelector(".roomcode");
      await p.evaluate(() => {
        let s = online.state;
        s.phase = "done";
        s.presence = Array(4).fill("online");
        s.score = [12, 9];
        s.highlights = {
          mvps: [0, 1],
          wins: [6, 6, 4, 1],
          lineup: ["Fernandaaa", "Victorious", "Lily", "Mateus"],
          card: { c: 3, p: 2 },
          bluff: { level: 9, p: 1 },
        };
        s.votes = [1, 2];
        s.players = ["Fernandaaa", "Victorious", "Lily", "Mateus"];
        s.mine = [2];
        s.counts = [1, 1, 1, 1];
        s.vira = 5;
        s.turn = 1;
        s.played = [];
        s.tricks = [];
        s.stake = 1;
        s.number = 1;
        s.legal = [];
        s.last = { team: 0 };
        s.version++;
        window.fetch = async () =>
          Response.json({ ...s, version: s.version + 1 });
      });
      await p.waitForSelector(".squads+.roomcode");
      await p.waitForTimeout(450);
      await p.screenshot({ path: "end-" + locale + ".png" });
      console.log(
        locale,
        await p
          .locator("dialog")
          .evaluate((e) => [
            e.scrollHeight - e.clientHeight,
            e.scrollWidth - e.clientWidth,
          ]),
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
