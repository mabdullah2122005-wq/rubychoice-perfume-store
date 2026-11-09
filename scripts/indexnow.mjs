// Tells Bing, Yandex, Seznam, Naver etc. (via IndexNow) about every URL in
// the live sitemap. Run after launching or after adding products:
//   node scripts/indexnow.mjs
// The key must match public/<key>.txt.
const HOST = "rubychoice.com";
const KEY = "dea6008978672402f1912da99cdc1a26";

const xml = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
  m[1].replace(/&amp;/g, "&")
);
if (urls.length === 0) throw new Error("No URLs found in sitemap");

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: `https://${HOST}/${KEY}.txt`,
    urlList: urls,
  }),
});
console.log(`IndexNow: HTTP ${res.status} for ${urls.length} URL(s)`);
