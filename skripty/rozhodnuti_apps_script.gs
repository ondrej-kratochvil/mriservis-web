/*
 * Ukládání odpovědí z průvodce /rozhodnuti/ do Google Tabulky Sensia.
 * Kód je ve skripty/rozhodnuti_apps_script.gs. Nasazení: Apps Script projekt „MRI průvodce odpovědi“ (účet ondrej.kratochvil@sensio.cz),
 * Webová aplikace, spouštět jako já, přístup Kdokoli. Tabulka:
 * https://docs.google.com/spreadsheets/d/1xUKSVFKmR6zX_T89lv5k_9I1BanBSomhYVYuB_18Nh4/edit
 * Každý vyplňující (id z prohlížeče) má jeden řádek, který se při každé odpovědi přepíše.
 */
var TABULKA_ID = '1xUKSVFKmR6zX_T89lv5k_9I1BanBSomhYVYuB_18Nh4';

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents);
    if (!d || typeof d.id !== 'string' || d.id.length > 40 || typeof d.odpovedi !== 'object') {
      return vystup({ok: false});
    }
    var list = SpreadsheetApp.openById(TABULKA_ID).getSheets()[0];
    var otazky = Object.keys(d.odpovedi).slice(0, 40);
    var hlavicka = ['Naposledy uloženo', 'ID', 'Kdo', 'Odesláno'].concat(otazky);
    if (list.getLastRow() === 0) {
      list.appendRow(hlavicka);
      list.setFrozenRows(1);
      list.getRange(1, 1, 1, hlavicka.length).setFontWeight('bold');
    }
    var stara = list.getRange(1, 1, 1, list.getLastColumn()).getValues()[0];
    otazky.forEach(function (q) {
      if (stara.indexOf(q) === -1) { stara.push(q); list.getRange(1, stara.length).setValue(q).setFontWeight('bold'); }
    });
    var radek = [new Date(), d.id, String(d.kdo || '').slice(0, 100), d.hotovo ? 'ano' : 'rozpracováno'];
    for (var i = 4; i < stara.length; i++) radek.push(String(d.odpovedi[stara[i]] || '').slice(0, 2000));
    var ids = list.getLastRow() > 1 ? list.getRange(2, 2, list.getLastRow() - 1, 1).getValues().map(function (r) { return r[0]; }) : [];
    var kde = ids.indexOf(d.id);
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
