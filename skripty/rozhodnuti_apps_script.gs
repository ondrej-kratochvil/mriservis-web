/*
 * Ukládání odpovědí z průvodce /rozhodnuti/ do Google Tabulky Sensia.
 * Kód je ve skripty/rozhodnuti_apps_script.gs. Nasazení: Apps Script projekt „MRI průvodce odpovědi“ (účet ondrej.kratochvil@sensio.cz),
 * Webová aplikace, spouštět jako já, přístup Kdokoli. Tabulka:
 * https://docs.google.com/spreadsheets/d/1xUKSVFKmR6zX_T89lv5k_9I1BanBSomhYVYuB_18Nh4/edit
 * Každý vyplňující (id z prohlížeče) má jeden řádek, který se při každé odpovědi přepíše.
 */
var TABULKA_ID = '1xUKSVFKmR6zX_T89lv5k_9I1BanBSomhYVYuB_18Nh4';

/* Text z formuláře nesmí Tabulka vyhodnotit jako vzorec. */
function bunka(v, max) {
  var s = String(v == null ? '' : v).slice(0, max);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

var MAX_SLOUPCU = 80;
var MAX_RADKU = 500;

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (e.postData.contents.length > 100000) return vystup({ok: false});
    var d = JSON.parse(e.postData.contents);
    if (!d || typeof d.id !== 'string' || d.id.length > 40 || typeof d.odpovedi !== 'object') {
      return vystup({ok: false});
    }
    var list = SpreadsheetApp.openById(TABULKA_ID).getSheets()[0];
    var otazky = Object.keys(d.odpovedi || {}).slice(0, 40).filter(function (q) { return q.length <= 300; });
    var hlavicka = ['Naposledy uloženo', 'ID', 'Kdo', 'Odesláno'].concat(otazky.map(function (q) { return bunka(q, 300); }));
    if (list.getLastRow() === 0) {
      list.appendRow(hlavicka);
      list.setFrozenRows(1);
      list.getRange(1, 1, 1, hlavicka.length).setFontWeight('bold');
    }
    var stara = list.getRange(1, 1, 1, list.getLastColumn()).getValues()[0];
    otazky.forEach(function (q) {
      if (stara.indexOf(q) === -1 && stara.length < MAX_SLOUPCU) { stara.push(q); list.getRange(1, stara.length).setValue(bunka(q, 300)).setFontWeight('bold'); }
    });
    var radek = [new Date(), bunka(d.id, 40), bunka(d.kdo || '', 100), d.hotovo ? 'ano' : 'rozpracováno'];
    for (var i = 4; i < stara.length; i++) radek.push(bunka(d.odpovedi[stara[i]] || '', 2000));
    var ids = list.getLastRow() > 1 ? list.getRange(2, 2, list.getLastRow() - 1, 1).getValues().map(function (r) { return r[0]; }) : [];
    var kde = ids.indexOf(d.id);
    if (kde === -1 && ids.length >= MAX_RADKU) return vystup({ok: false});
    if (kde === -1) list.appendRow(radek);
    else list.getRange(kde + 2, 1, 1, radek.length).setValues([radek]);
    if (d.hotovo) {
      /* Jméno v předmětu, aby se test nepletl se skutečnou odpovědí MRI Servisu. */
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Průvodce MRI Servis: odpovědi odeslal(a) ' + (String(d.kdo || '').slice(0, 100) || 'neuvedeno'),
        'Odpovědi: https://docs.google.com/spreadsheets/d/' + TABULKA_ID + '/edit');
    }
    return vystup({ok: true});
  } finally {
    lock.releaseLock();
  }
}

function vystup(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
