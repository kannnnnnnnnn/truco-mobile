const version = "truco-brasil-v82-rematch-direction";
const files = [
  "./",
  "index.html","finale.js","trophy.webp",
  ...["en","zh","pt"].flatMap(l=>Array.from({length:9},(_,i)=>"audio/final-"+l+i+".mp3")),"sad-rezo.webp",
  "game.js","finish.css","finish.js","shore.mp3","stands.mp3","felt.mp3",
  "online.js",
  "wardrobe.webp",
  "online.css",
  ...["", "zh/", "pt/"].flatMap((folder) =>
    [6, 9, 12].flatMap((level) =>
      [0, 1, 3].flatMap((p) =>
        [0, 1, 2].map(
          (v) =>
            "audio/" + folder + "raise" + level + "-" + p + "-" + v + ".mp3",
        ),
      ),
    ),
  ),
  ...["", "zh/", "pt/"].flatMap((folder) =>
    [0, 1, 3].flatMap((p) =>
      [0, 1, 2].map((v) => "audio/" + folder + "shout-" + p + "-" + v + ".mp3"),
    ),
  ),
  "journey.js",
  "journey.css",
  "poses.css",
  "rezo-wave.jpg",
  "rezo-think.jpg",
  "cities.webp",
  "city1.mp3",
  "city2.mp3",
  "city3.mp3",
  "city4.mp3",
  ...["", "zh/", "pt/"].flatMap((folder) =>
    Array.from(
      { length: 14 },
      (_, i) =>
        "audio/" + folder + (i < 11 ? "rezo-story-" : "partner-") + i + ".mp3",
    ),
  ),
  "locale.js",
  "presentation.js",
  "premium.css",
  "cast.webp",
  "sunset.webp",
  "king.webp",
  "queen.webp",
  "jack.webp",
  "aces.webp",
  "dino-back.webp",
  "poses.webp",
  "mascot.js",
  ...[4, 2, 2, 2, 2, 2, 6, 6, 4, 6, 4].flatMap((n, i) =>
    Array.from({ length: n }, (_, j) => "audio/rezo-" + i + "-" + j + ".mp3"),
  ),
  ...[
    "groove",
    "drive",
    "victory",
    "defeat",
    "call3",
    "call6",
    "call9",
    "call12",
  ].map((id) => id + ".mp3"),
  "guide.js",
  "tutorial.js",
  "bia.webp",
  ...Array.from({ length: 8 }, (_, i) => "audio/bia-" + (i + 1) + ".mp3"),
  "cards.js",
  "table.wav",
  "menu.mp3",
  "table.mp3",
  "style.css",
  "bay.webp",
  "bay-zh.webp",
  "bay-pt.webp",
  "players.webp",
  "reactions.webp",
  "title.woff2",
  "body.woff2",
  "app.webmanifest",
  "dino192.png",
  "dino512.png",
  ...Array.from({ length: 165 }, (_, i) => "audio/" + i + ".mp3"),
];
for (const locale of ["zh", "pt"]) {
  const speech = files.filter((f) => /^audio\/(rezo-\d|bia-)/.test(f));
  for (let p = 1; p <= 3; p++)
    for (let i = 0; i < 11; i++) speech.push("audio/" + p + "-" + i + ".mp3");
  files.push(
    ...speech.map((path) => path.replace("audio/", "audio/" + locale + "/")),
  );
}
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then(async (cache) => {
        const ordered = [...files].sort(
          (a, b) =>
            Number(a.startsWith("audio/")) - Number(b.startsWith("audio/")),
        );
        for (let i = 0; i < ordered.length; i += 10)
          for (let attempt = 0; ; attempt++) {
            try {
              await cache.addAll(
                ordered
                  .slice(i, i + 10)
                  .map((path) => new Request(path, { priority: "low" })),
              );
              break;
            } catch (err) {
              if (attempt >= 3) throw err;
              await new Promise((resolve) =>
                setTimeout(resolve, 300 * (attempt + 1)),
              );
            }
          }
      })
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((n) => /^truco-brasil-v[0-9]/.test(n) && n !== version)
          .map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  if (
    event.request.method !== "GET" ||
    new URL(event.request.url).origin !== location.origin
  )
    return;
  event.respondWith(
    caches.open(version).then(async (cache) => {
      let cached = await cache.match(event.request);
      if (cached) return cached;
      return fetch(event.request);
    }),
  );
});

