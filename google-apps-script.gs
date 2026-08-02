/**
 * TalentRank Comment Status Tracker — Google Sheet database backend
 * ------------------------------------------------------------------
 * Paste this whole file into Extensions ▸ Apps Script of a Google Sheet,
 * then Deploy ▸ New deployment ▸ Web app:
 *   Execute as:      Me
 *   Who has access:  Anyone
 * Copy the resulting /exec URL into SHEET_API_URL inside index.html.
 *
 * GET  /exec            -> { ok: true, rows: [...] }
 * POST /exec  { action: "save", items: [ {rowId, no, website, keyword,
 *               status, updatedBy, updatedAt}, ... ] }
 *      -> { ok: true, saved: n }
 */

var SHEET_NAME = 'Status';
var HEADERS = ['RowID', 'No', 'Website', 'Keyword', 'Status', 'UpdatedBy', 'UpdatedAt'];

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 320);
    sheet.setColumnWidth(3, 320);
  }
  return sheet;
}

function jsonOut(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function asIso(value) {
  if (!value) return '';
  if (Object.prototype.toString.call(value) === '[object Date]') return value.toISOString();
  return String(value);
}

function doGet() {
  try {
    var sheet = getSheet();
    var last = sheet.getLastRow();
    var rows = [];

    if (last > 1) {
      var values = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
      for (var i = 0; i < values.length; i++) {
        var r = values[i];
        if (!r[0]) continue;
        rows.push({
          rowId: String(r[0]),
          no: String(r[1] || ''),
          website: String(r[2] || ''),
          keyword: String(r[3] || ''),
          status: String(r[4] || 'initial'),
          updatedBy: String(r[5] || ''),
          updatedAt: asIso(r[6])
        });
      }
    }
    return jsonOut({ ok: true, rows: rows });
  } catch (error) {
    return jsonOut({ ok: false, error: String(error) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);

    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var items = body.items || (body.rowId ? [body] : []);
    if (!items.length) return jsonOut({ ok: true, saved: 0 });

    var sheet = getSheet();
    var last = sheet.getLastRow();
    var indexByRowId = {};

    if (last > 1) {
      var ids = sheet.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (ids[i][0]) indexByRowId[String(ids[i][0])] = i + 2;
      }
    }

    var appends = [];
    for (var j = 0; j < items.length; j++) {
      var item = items[j];
      if (!item || !item.rowId) continue;
      var record = [
        String(item.rowId),
        item.no || '',
        item.website || '',
        item.keyword || '',
        item.status || 'initial',
        item.updatedBy || '',
        item.updatedAt || new Date().toISOString()
      ];
      var at = indexByRowId[String(item.rowId)];
      if (at) {
        sheet.getRange(at, 1, 1, HEADERS.length).setValues([record]);
      } else {
        appends.push(record);
      }
    }

    if (appends.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, appends.length, HEADERS.length).setValues(appends);
    }

    return jsonOut({ ok: true, saved: items.length });
  } catch (error) {
    return jsonOut({ ok: false, error: String(error) });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}
