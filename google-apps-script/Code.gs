/**
 * Unika Gaming Shop - Secondary Backup & Auto-Failover Backend (Google Apps Script)
 *
 * SETUP INSTRUCTIONS:
 * 1. Create a new Google Sheet (e.g., "Unika Gaming Shop Backup").
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any existing code in Code.gs and paste this entire script.
 * 4. (Optional) Set SECRET_KEY below if you want request authentication, and put the
 *    same value in GOOGLE_SHEETS_BACKUP_SECRET on your server.
 * 5. Run `setupSheets` once from the Apps Script editor (or it auto-creates on first sync).
 * 6. Click Deploy -> New deployment -> Select type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 7. Copy the Web App URL (https://script.google.com/macros/s/.../exec) and paste it
 *    in your Admin Panel -> Google Sheets Backup tab (or GOOGLE_SHEETS_WEBHOOK_URL).
 */

var SPREADSHEET_ID = '1cNhBol8IjCcbrSWnwPs-NflWYDsKqJNOHddyaiVKNtE'; // Target Google Sheet ID (or leave blank to use container-bound active sheet)
var SECRET_KEY = ''; // Optional shared secret; leave empty if not using GOOGLE_SHEETS_BACKUP_SECRET

var SHEETS_SCHEMA = {
  games: [
    'id', 'name', 'title', 'slug', 'category', 'image', 'bannerUrl', 'iconUrl',
    'currencyName', 'idTypeLabel', 'idPlaceholder', 'hasServerZone', 'zoneLabel',
    'zonePlaceholder', 'serverList', 'badge', 'packages', 'isSlider', 'isFeatured',
    'isTopSelling', 'active', 'deliverySpeed', 'rating', 'salesCount', 'createdAt',
    'description'
  ],
  orders: [
    'id', 'orderNumber', 'gameId', 'gameName', 'packageId', 'packageName', 'price',
    'originalPrice', 'discountAmount', 'promoCode', 'paymentMethod', 'transactionId',
    'trxId', 'userId', 'zoneId', 'customerName', 'userName', 'customerEmail',
    'customerWhatsapp', 'customerPhone', 'date', 'status', 'robloxEmail', 'robloxPass',
    'secretCode', 'adminNote', 'birthdayName', 'birthdayNickname', 'birthdayNote',
    'birthdayPhoto', 'walletDeducted', 'walletRefunded', 'walletOwnerId',
    'accountId', 'accountEmail', 'isGuestOrder'
  ],
  users: [
    'id', 'name', 'email', 'phone', 'whatsapp', 'password', 'joinDate', 'createdAt',
    'avatar', 'photo', 'totalSpent', 'orderCount', 'walletBalance'
  ],
  admins: [
    'id', 'username', 'name', 'adminId', 'password', 'role', 'whatsapp', 'isPrimary', 'createdAt'
  ],
  topups: [
    'id', 'userId', 'userEmail', 'amount', 'platform', 'transactionId', 'status',
    'date', 'draftByRole', 'draftByAdmin', 'note'
  ],
  adjustments: [
    'id', 'adminName', 'adminEmail', 'userEmail', 'amount', 'type', 'reason', 'date'
  ],
  promocodes: [
    'id', 'code', 'type', 'discountType', 'discountValue', 'minOrderAmount',
    'maxDiscountAmount', 'startDate', 'endDate', 'usageCount', 'maxUses',
    'usedByUsers', 'active', 'createdAt'
  ],
  chats: [
    'id', 'userId', 'userName', 'role', 'text', 'timestamp', 'conversationId',
    'senderId', 'senderName', 'senderRole', 'isRead', 'adminName'
  ],
  admin_chats: [
    'id', 'senderId', 'senderName', 'senderRole', 'recipientId', 'text', 'image',
    'timestamp', 'reactions'
  ],
  admin_presences: [
    'adminId', 'username', 'role', 'lastActive'
  ],
  settings: [
    'key', 'value'
  ]
};

var JSON_FIELDS = {
  serverList: true,
  packages: true,
  usedByUsers: true,
  reactions: true
};

var NUMBER_FIELDS = {
  price: true,
  originalPrice: true,
  discountAmount: true,
  rating: true,
  salesCount: true,
  totalSpent: true,
  orderCount: true,
  walletBalance: true,
  amount: true,
  discountValue: true,
  minOrderAmount: true,
  maxDiscountAmount: true,
  usageCount: true,
  maxUses: true
};

var BOOLEAN_FIELDS = {
  hasServerZone: true,
  isSlider: true,
  isFeatured: true,
  isTopSelling: true,
  active: true,
  isPrimary: true,
  isRead: true,
  walletDeducted: true,
  walletRefunded: true,
  isGuestOrder: true
};

function getTargetSpreadsheet(overrideId) {
  var id = String(overrideId || SPREADSHEET_ID || '').trim();
  if (id) {
    return SpreadsheetApp.openById(id);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function setupSheets(overrideId) {
  var ss = getTargetSpreadsheet(overrideId);
  var sheetNames = Object.keys(SHEETS_SCHEMA);
  for (var i = 0; i < sheetNames.length; i++) {
    ensureSheet(ss, sheetNames[i]);
  }
  return sheetNames;
}

function ensureSheet(ss, sheetName) {
  var headers = SHEETS_SCHEMA[sheetName];
  if (!headers) {
    throw new Error('Unknown sheet name: ' + sheetName);
  }
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  } else {
    var existingHeaders = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), headers.length)).getValues()[0];
    var changed = false;
    for (var i = 0; i < headers.length; i++) {
      if (existingHeaders[i] !== headers[i]) {
        existingHeaders[i] = headers[i];
        changed = true;
      }
    }
    if (changed) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  }
  return sheet;
}

function getKeyField(sheetName) {
  if (sheetName === 'admin_presences') return 'adminId';
  if (sheetName === 'settings') return 'key';
  return 'id';
}

function serializeCell(field, value) {
  if (value === undefined || value === null) return '';
  if (JSON_FIELDS[field] || typeof value === 'object') {
    return JSON.stringify(value);
  }
  return value;
}

function deserializeCell(field, value) {
  if (value === '' || value === null || value === undefined) return undefined;
  if (JSON_FIELDS[field] && typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch (e) {
      return value;
    }
  }
  if (BOOLEAN_FIELDS[field]) {
    if (typeof value === 'boolean') return value;
    if (value === 'true' || value === 'TRUE' || value === 1) return true;
    if (value === 'false' || value === 'FALSE' || value === 0) return false;
  }
  if (NUMBER_FIELDS[field]) {
    var num = Number(value);
    if (!isNaN(num) && value !== '') return num;
  }
  return value;
}

function readSheetObjects(ss, sheetName) {
  var sheet = ensureSheet(ss, sheetName);
  var lastRow = sheet.getLastRow();
  var headers = SHEETS_SCHEMA[sheetName];
  if (lastRow <= 1) return [];

  var values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  var rows = [];
  for (var r = 0; r < values.length; r++) {
    var obj = {};
    var hasAny = false;
    for (var c = 0; c < headers.length; c++) {
      var field = headers[c];
      var parsed = deserializeCell(field, values[r][c]);
      if (parsed !== undefined) {
        obj[field] = parsed;
        hasAny = true;
      }
    }
    if (hasAny) {
      rows.push(obj);
    }
  }
  return rows;
}

function readSettingsObject(ss) {
  var rows = readSheetObjects(ss, 'settings');
  var result = {
    sliderGameIds: [],
    featuredGameIds: []
  };
  for (var i = 0; i < rows.length; i++) {
    var k = rows[i].key;
    var v = rows[i].value;
    if (!k) continue;
    if (typeof v === 'string' && (v.charAt(0) === '[' || v.charAt(0) === '{')) {
      try {
        result[k] = JSON.parse(v);
      } catch (e) {
        result[k] = v;
      }
    } else if (v === 'true') {
      result[k] = true;
    } else if (v === 'false') {
      result[k] = false;
    } else {
      result[k] = v;
    }
  }
  return result;
}

function writeSettingsObject(ss, settingsObj) {
  var sheet = ensureSheet(ss, 'settings');
  var entries = [];
  var keys = Object.keys(settingsObj || {});
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    var v = settingsObj[k];
    if (v === undefined) continue;
    entries.push([k, typeof v === 'object' ? JSON.stringify(v) : String(v)]);
  }
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).clearContent();
  }
  if (entries.length > 0) {
    sheet.getRange(2, 1, entries.length, 2).setValues(entries);
  }
}

function replaceSheetObjects(ss, sheetName, records) {
  if (sheetName === 'settings') {
    writeSettingsObject(ss, records || {});
    return;
  }
  var sheet = ensureSheet(ss, sheetName);
  var headers = SHEETS_SCHEMA[sheetName];
  var list = Array.isArray(records) ? records : [];

  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).clearContent();
  }

  if (list.length === 0) return;

  var rows = [];
  for (var r = 0; r < list.length; r++) {
    var item = list[r] || {};
    var row = [];
    for (var c = 0; c < headers.length; c++) {
      row.push(serializeCell(headers[c], item[headers[c]]));
    }
    rows.push(row);
  }
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function upsertRecord(ss, sheetName, record) {
  if (sheetName === 'settings') {
    var current = readSettingsObject(ss);
    var merged = Object.assign({}, current, record || {});
    writeSettingsObject(ss, merged);
    return merged;
  }

  var sheet = ensureSheet(ss, sheetName);
  var headers = SHEETS_SCHEMA[sheetName];
  var keyField = getKeyField(sheetName);
  var keyColIndex = headers.indexOf(keyField);
  var keyValue = String((record && record[keyField]) || '');

  if (!keyValue) {
    throw new Error('Missing key field "' + keyField + '" for sheet "' + sheetName + '"');
  }

  var rowValues = [];
  for (var c = 0; c < headers.length; c++) {
    rowValues.push(serializeCell(headers[c], record[headers[c]]));
  }

  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var keys = sheet.getRange(2, keyColIndex + 1, lastRow - 1, 1).getValues();
    for (var r = 0; r < keys.length; r++) {
      if (String(keys[r][0]) === keyValue) {
        sheet.getRange(r + 2, 1, 1, headers.length).setValues([rowValues]);
        return record;
      }
    }
  }

  sheet.appendRow(rowValues);
  return record;
}

function deleteRecordByKey(ss, sheetName, keyValue) {
  var sheet = ensureSheet(ss, sheetName);
  var headers = SHEETS_SCHEMA[sheetName];
  var keyField = getKeyField(sheetName);
  var keyColIndex = headers.indexOf(keyField);
  var targetKey = String(keyValue || '');

  var lastRow = sheet.getLastRow();
  if (lastRow <= 1 || !targetKey) return false;

  var keys = sheet.getRange(2, keyColIndex + 1, lastRow - 1, 1).getValues();
  for (var r = keys.length - 1; r >= 0; r--) {
    if (String(keys[r][0]) === targetKey) {
      sheet.deleteRow(r + 2);
      return true;
    }
  }
  return false;
}

function adjustUserWallet(ss, userIdOrEmail, delta) {
  var users = readSheetObjects(ss, 'users');
  var cleanKey = String(userIdOrEmail || '').trim().toLowerCase();
  var target = null;

  for (var i = 0; i < users.length; i++) {
    var u = users[i];
    if (
      String(u.id || '').toLowerCase() === cleanKey ||
      String(u.email || '').trim().toLowerCase() === cleanKey
    ) {
      target = u;
      break;
    }
  }

  if (!target) {
    return { success: false, error: 'User not found in Google Sheets backup' };
  }

  var currentBal = Number(target.walletBalance || 0);
  var change = Number(delta || 0);
  if (change < 0 && currentBal < Math.abs(change)) {
    return { success: false, error: 'Insufficient wallet balance. Available: ৳' + currentBal };
  }

  var newBalance = Math.max(0, Math.round((currentBal + change) * 100) / 100);
  target.walletBalance = newBalance;
  upsertRecord(ss, 'users', target);

  return { success: true, newBalance: newBalance, user: target };
}

function jsonOutput(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function verifySecret(provided) {
  if (!SECRET_KEY) return true;
  return String(provided || '') === String(SECRET_KEY);
}

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    if (!verifySecret(params.secret)) {
      return jsonOutput({ success: false, error: 'Unauthorized secret key' });
    }

    var action = params.action || 'ping';
    var ss = getTargetSpreadsheet(params.spreadsheetId);

    if (action === 'ping') {
      var sheets = setupSheets(params.spreadsheetId);
      return jsonOutput({
        success: true,
        status: 'online',
        spreadsheetId: ss.getId(),
        spreadsheetName: ss.getName(),
        sheets: sheets,
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'getAll') {
      setupSheets(params.spreadsheetId);
      var data = {
        games: readSheetObjects(ss, 'games'),
        orders: readSheetObjects(ss, 'orders'),
        users: readSheetObjects(ss, 'users'),
        admins: readSheetObjects(ss, 'admins'),
        topups: readSheetObjects(ss, 'topups'),
        adjustments: readSheetObjects(ss, 'adjustments'),
        promocodes: readSheetObjects(ss, 'promocodes'),
        chats: readSheetObjects(ss, 'chats'),
        admin_chats: readSheetObjects(ss, 'admin_chats'),
        admin_presences: readSheetObjects(ss, 'admin_presences'),
        settings: readSettingsObject(ss)
      };
      return jsonOutput({
        success: true,
        spreadsheetId: ss.getId(),
        data: data,
        timestamp: new Date().toISOString()
      });
    }

    return jsonOutput({ success: false, error: 'Unknown GET action: ' + action });
  } catch (err) {
    return jsonOutput({ success: false, error: err && err.message ? err.message : String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(raw);

    if (!verifySecret(body.secret)) {
      return jsonOutput({ success: false, error: 'Unauthorized secret key' });
    }

    var ss = getTargetSpreadsheet(body.spreadsheetId);
    setupSheets(body.spreadsheetId);

    var action = body.action || '';

    if (action === 'ping') {
      return jsonOutput({
        success: true,
        status: 'online',
        spreadsheetId: ss.getId(),
        spreadsheetName: ss.getName(),
        sheets: Object.keys(SHEETS_SCHEMA),
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'getAll') {
      return jsonOutput({
        success: true,
        data: {
          games: readSheetObjects(ss, 'games'),
          orders: readSheetObjects(ss, 'orders'),
          users: readSheetObjects(ss, 'users'),
          admins: readSheetObjects(ss, 'admins'),
          topups: readSheetObjects(ss, 'topups'),
          adjustments: readSheetObjects(ss, 'adjustments'),
          promocodes: readSheetObjects(ss, 'promocodes'),
          chats: readSheetObjects(ss, 'chats'),
          admin_chats: readSheetObjects(ss, 'admin_chats'),
          admin_presences: readSheetObjects(ss, 'admin_presences'),
          settings: readSettingsObject(ss)
        },
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'syncAll') {
      var data = body.data || {};
      var collections = Object.keys(SHEETS_SCHEMA);
      for (var i = 0; i < collections.length; i++) {
        var name = collections[i];
        if (data[name] !== undefined) {
          replaceSheetObjects(ss, name, data[name]);
        }
      }
      return jsonOutput({
        success: true,
        syncedAt: new Date().toISOString()
      });
    }

    if (action === 'upsert') {
      var updated = upsertRecord(ss, body.sheet, body.record);
      return jsonOutput({
        success: true,
        record: updated,
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'delete') {
      var deleted = deleteRecordByKey(ss, body.sheet, body.id);
      return jsonOutput({
        success: true,
        deleted: deleted,
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'saveSettings') {
      writeSettingsObject(ss, body.settings || {});
      return jsonOutput({
        success: true,
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'adjustWallet') {
      var walletRes = adjustUserWallet(ss, body.userIdOrEmail, body.delta);
      return jsonOutput(walletRes);
    }

    return jsonOutput({ success: false, error: 'Unknown POST action: ' + action });
  } catch (err) {
    return jsonOutput({ success: false, error: err && err.message ? err.message : String(err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignore) {}
  }
}
