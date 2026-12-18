# How to add your own photos

The website shows drawn sample pictures until you add a real photo.
As soon as a photo with the right name is in the `photos/` folder, the site uses it instead. No code changes are needed.

## How to upload (on GitHub)
1. Open github.com/kunalchitkara010/prints-by-mk and click the **photos** folder.
2. Click **Add file → Upload files**, drag your photos in, and click **Commit changes**.
3. Netlify updates the live site within a minute.

To replace a photo, upload a new one with the **same name**. To remove it, delete the file and the drawn sample comes back.

## Photo rules
- Save as **.jpg** with a lowercase name, exactly as listed below.
- Landscape (4:3) works best, about 1600 px wide and under 500 KB.

## Names

**Product cards on the home page:** `photos/<product>.jpg`
**Extra photos on a product page (up to 3):** `photos/<product>-1.jpg`, `-2.jpg`, `-3.jpg`

| Product | name to use |
|---|---|
| Polaroids | polaroids |
| Greeting Cards | greeting-cards |
| Magazines (personalised) | photo-magazines |
| Frames | frames |
| Bookmarks | bookmarks |
| Posters | posters |
| Spiral-bound Items | spiral |
| Calendars | calendars |
| Tent Cards | tent-cards |
| Wallet Cards | wallet-cards |
| Stickers | stickers |
| Banners | banners |
| Large-Format Printing | large-format |
| Branded Products | branded-products |
| Lanyards | lanyards |
| Magazines (corporate) | magazines |
| Catalogues | catalogues |
| Visiting Cards | visiting-cards |
| Flyers | flyers |

Example: `photos/polaroids.jpg` (home card), `photos/polaroids-1.jpg` (first photo on the Polaroids page).

**Occasion tiles and banners:** `photos/occasion-<occasion>.jpg`, where the occasion is one of
`birthday`, `anniversary`, `christmas`, `new-year`.
Example: `photos/occasion-christmas.jpg`

**A product inside an occasion page:** `photos/<occasion>-<product>.jpg`
Example: `photos/christmas-branded-products.jpg` (the Secret Santa tote bag card).

## Design templates (Frames, Calendars)

Ready-made designs show in a **Designs** list on the product page. The image files are in `photos/templates/`:

| Product | Design | File |
|---|---|---|
| Frames | Song frame | frame-song.jpg |
| Frames | Star map | frame-star-map.jpg |
| Calendars | Photo calendar | calendar-photo.jpg |
| Calendars | Vintage stamp | calendar-vintage.jpg |

To replace a design, upload a new image with the same name. To add a new design, send it to Claude: it needs a line in the `TPL` list in `index.html` (name, file, short description, and where the customer's photo goes, if anywhere).
