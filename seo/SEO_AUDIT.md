# SEO audit, December 2026

Checked on the live site on 20 December 2026, before (82 pages) and after (90 pages) the changes below.
Most of the local words come from Google's own suggestions for Pakistan on the same day.

## What was wrong, and what was done

| # | Problem | Why it matters | Fix |
|---|---|---|---|
| 1 | Every page's saved HTML had a grey loading placeholder where the content should be. The real text came after the footer and was moved into place by a script. | Google usually runs the script. Bing and AI assistants often don't, so they saw an empty page. | Loading placeholders removed from all pre-built pages. The real text is now in the page from the first byte. |
| 2 | Photos uploaded in the admin were blocked by robots.txt: 39 photos on 7 products, and the main photo of 5 of them. | Blocked photos can't appear in Google Images or with the product. | `/api/media/` is open to search engines. The rest of `/api` stays closed. |
| 3 | Product cards linked only to addresses with `?color=` on the end. | Google found no plain link to any product, only copies. | Cards link to the plain address. The colour is added only when a shopper picks another one. |
| 4 | Only the first 12 products of a page were in its HTML. The rest load on scroll. | Google doesn't scroll. | A folded price list under the products links to every one, with its price and sizes. |
| 5 | 45 of 82 titles were 61 to 79 characters. | Google cuts them at about 60. | All titles are 60 or less, with the searched words first. |
| 6 | `/shop`, the natural page for "ladies undergarments", "inner wear" and "garments", had no text at all. | Nothing to rank on. | Text, questions, a price list and guide links added. |
| 7 | Local words (brazier, foam, net, fancy, silk, shameez, night suit, winter) were missing or rare. | People search with these words. | Each was added once, on the page it belongs to. Two new pages: silk & satin, and winter night suits. |
| 8 | The sitemap listed old sample photos and said every page changed "now". | Google ignores dates it can't trust. | Real product photos and real dates. |
| 9 | The shop's own search found nothing for "garments", "lingries", "shameez", "nighti" or "penty", and showed the whole shop for any word in Urdu script. | Lost customers. | It understands local spellings, Roman Urdu and Urdu script. |
| 10 | Missing exchange details in the product markup. | Google shows them with products. | Added, matching the exchange policy page. |

## Measured on the live site

| | Before | After |
|---|---|---|
| Pages with their main heading and text in the saved HTML | 0 of 82 | 90 of 90 |
| Words of real content per page, on average, in the saved HTML | 1 | 501 |
| Titles over 60 characters | 45 | 0 |
| Descriptions over 160 characters | 9 | 0 |
| Products with a plain link from another page | 0 of 34 | 34 of 34 |
| Products found by searching "garments" in the shop | 0 | 34 |

Phone speed (Lighthouse, middle of three runs, after): homepage 95, shop page 99, product page 99, guide 97.
These scores depend heavily on how busy the testing computer is: runs on the same page before the change ranged
from 66 to 93, so compare only runs with a similar `benchmarkIndex`.

## What was already fine

Every page answered, canonical addresses were right, nothing was blocked by mistake except the photos in row 2,
product markup was valid, and phone speed was good. Lighthouse's SEO score was 100 on every page tested,
which shows how little that score says about problems 1 to 9.

## Left alone on purpose

- **No pages per city** ("bra in Lahore"). Google treats near-identical city pages as spam.
- **No pages for things we don't stock** (strapless, nursing, bands 44 and 46, other brands).
- **No review stars.** There are no reviews yet, and invented ones break Google's rules.
- **No FAQ stars or drop-downs expected in Google.** Google stopped showing them in May 2026. The questions stay because shoppers read them.
- **No change to checkout, payment, prices or tracking.**

## Rules to keep

1. One page per meaning. A new word goes on the page it belongs to (see `keyword-map.csv`), not on a new page with the same products.
2. Never add a `loading.tsx` above a pre-built shop page (problem 1).
3. Titles: 60 characters or less. Descriptions: 160 or less.
4. Say satin, not silk, when a piece is satin.
5. Pages for girls use plain words and product-only photos, and don't link to bridal or fancy pieces in the page itself.
