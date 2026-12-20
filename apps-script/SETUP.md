# Turn on photo uploads (one time, about 5 minutes)

Customers' photos and order details will be saved to **your Google Drive** and a **Google Sheet**, and you'll get an email for each order. It's free and uses the shop Google account.

1. On a computer, sign in to Google as **shop.printsbymk@gmail.com** and open **script.google.com**.
2. Click **New project**. Rename it (top left) to **Prints by MK uploads**.
3. Delete everything in the editor, then paste the whole of `Code.gs` from this folder. Click **Save** (the disk icon).
4. In the toolbar, choose the function **setup** and click **Run**.
   - Google asks for permission. Click **Review permissions**, pick the shop account, then **Advanced** → **Go to Prints by MK uploads (unsafe)** → **Allow**. (It says "unsafe" only because you wrote the script yourself; it can only reach your own Drive, Sheets and email.)
   - When it finishes, a folder **Prints by MK – Orders** and a sheet with the same name are in your Drive.
5. Click **Deploy** → **New deployment**. Click the gear next to "Select type" and choose **Web app**.
   - Description: `uploads`
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy**, then copy the **Web app URL** (it ends in `/exec`).
6. Send that URL to Claude, or paste it into `index.html` here:

   ```js
   uploadUrl: 'https://script.google.com/macros/s/…/exec'
   ```

## Where to see orders
- **Sheet → Orders tab:** one row per order: order ID, customer, items, total, number of photos, link to the photos folder, notes.
- **Sheet → Items tab:** one row per product with type, size, quantity, background, template, filter, text, layout and designs, photos and instructions.
- **Drive → Prints by MK – Orders → MK-…:** one folder per order, with a subfolder per product holding the photos, numbered in order.

## If you change Code.gs later
Deploy → **Manage deployments** → edit (pencil) → Version: **New version** → Deploy. The URL stays the same.
