/**
 * Prints by MK — order + photo uploads to Google Drive and Google Sheets.
 * Paste this whole file into a new Apps Script project (script.google.com) signed in as the shop account,
 * run setup() once, then deploy as a Web app (Execute as: Me, Who has access: Anyone). See SETUP.md.
 */
const SHOP_EMAIL = 'shop.printsbymk@gmail.com';   // where new-order emails go
const ROOT_NAME = 'Prints by MK – Orders';
const ORDER_COLS = ['Received', 'Order ID', 'Status', 'Customer', 'City / area', 'Needed by', 'Items', 'Total (₹)', 'Photos', 'Photos folder', 'Notes'];
const ITEM_COLS = ['Order ID', 'Item', 'Product', 'Type', 'Size', 'Quantity', 'Price (₹)', 'Print', 'Background', 'Template', 'Filter', 'Text', 'Text placement', 'Text style', 'Designs', 'Photos', 'Instructions', 'All details', 'Photos folder'];

function doGet() { return json({ ok: true, service: 'Prints by MK uploads' }); }

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (!/^MK-\d{6}-[A-Z0-9]{4}$/.test(b.id || '')) throw new Error('bad order id');
    let out;
    if (b.a === 'start') out = start_(b);
    else if (b.a === 'photo') out = photo_(b);
    else if (b.a === 'finish') out = finish_(b);
    else throw new Error('unknown action');
    return json(Object.assign({ ok: true }, out));
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  }
}

function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function root_() {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('ROOT');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder(ROOT_NAME); p.setProperty('ROOT', f.getId()); return f;
}

function sheet_() {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('SHEET');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  const ss = SpreadsheetApp.create(ROOT_NAME);
  DriveApp.getFileById(ss.getId()).moveTo(root_());
  const o = ss.getSheets()[0]; o.setName('Orders'); o.appendRow(ORDER_COLS); o.setFrozenRows(1); o.getRange(1, 1, 1, ORDER_COLS.length).setFontWeight('bold').setBackground('#F5C230');
  const it = ss.insertSheet('Items'); it.appendRow(ITEM_COLS); it.setFrozenRows(1); it.getRange(1, 1, 1, ITEM_COLS.length).setFontWeight('bold').setBackground('#F3EAD3');
  p.setProperty('SHEET', ss.getId());
  return ss;
}

function orderFolder_(id, create) {
  const r = root_(), it = r.getFoldersByName(id);
  if (it.hasNext()) return it.next();
  if (!create) throw new Error('order not started');
  return r.createFolder(id);
}

function start_(b) {
  const of = orderFolder_(b.id, true), folders = {};
  (b.items || []).forEach(x => {
    if (!x.photos) return;
    const name = x.n + ' - ' + String(x.name || 'Item').slice(0, 60);
    const ex = of.getFoldersByName(name);
    folders[x.uid] = (ex.hasNext() ? ex.next() : of.createFolder(name)).getId();
  });
  return { folders: folders, url: of.getUrl() };
}

function photo_(b) {
  if (!b.data || b.data.length > 20e6) throw new Error('photo too large');
  const f = DriveApp.getFolderById(b.folder), parents = f.getParents();
  if (!parents.hasNext() || parents.next().getName() !== b.id) throw new Error('wrong folder');
  const name = String(b.name || 'photo.jpg').replace(/[^\w .()&-]/g, '').slice(0, 80) || 'photo.jpg';
  f.createFile(Utilities.newBlob(Utilities.base64Decode(b.data), 'image/jpeg', name));
  return {};
}

function finish_(b) {
  const of = orderFolder_(b.id, false), ss = sheet_(), m = b.meta || {}, items = b.items || [];
  const lines = items.map(x => x.n + '. ' + x.name + (x.qty > 1 ? ' × ' + x.qty : '') + ' — ' + (x.price != null ? '₹' + x.price * x.qty : 'price on chat'));
  ss.getSheetByName('Orders').appendRow([new Date(), b.id, 'New', m.name || '', m.city || '', m.date || '', lines.join('\n'), m.total || 0, b.photos || 0, of.getUrl(), m.notes || '']);
  const sub = {}; const it = of.getFolders(); while (it.hasNext()) { const f = it.next(); sub[f.getName().split(' - ')[0]] = f.getUrl(); }
  const sh = ss.getSheetByName('Items');
  items.forEach(x => {
    const s = x.spec || {};
    sh.appendRow([b.id, x.n, s.Product || x.name, s.Type || '', s.Size || '', s.Quantity || x.qty, x.price != null ? x.price * x.qty : '', s.Print || '', s.Background || '', s.Template || '', s.Filter || '',
      s.Text || '', s['Text placement'] || '', s['Text style'] || '', s.Designs || '', s.Photos || x.photos || 0, s.Instructions || '', (x.lines || []).join('\n'), sub[String(x.n)] || '']);
  });
  try {
    MailApp.sendEmail(SHOP_EMAIL, 'New order ' + b.id + (m.name ? ' from ' + m.name : ''),
      'New order on printsbymk.in\n\nOrder: ' + b.id + '\nCustomer: ' + (m.name || '-') + '\nDelivery: ' + (m.city || '-') + '\nNeeded by: ' + (m.date || '-') +
      '\n\n' + items.map(x => x.n + '. ' + x.name + '\n   ' + (x.lines || []).join('\n   ')).join('\n\n') +
      '\n\nPhotos (' + (b.photos || 0) + '): ' + of.getUrl() + '\nOrders sheet: ' + ss.getUrl() + '\n\nThe customer will also message you on WhatsApp or Instagram with this order ID.');
  } catch (e) {}
  return {};
}

/** Run once from the editor: creates the Drive folder and the Orders sheet and asks for permissions. */
function setup() {
  const r = root_(), ss = sheet_();
  Logger.log('Orders folder: ' + r.getUrl());
  Logger.log('Orders sheet: ' + ss.getUrl());
}
