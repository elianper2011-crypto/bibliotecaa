/* Google Apps Script (Server side)
   Deploy as "Web App" (ejecutar como: Yo, Acceso: Cualquiera, incluso anónimo o "Anyone" según tu preferencia).
   Este script recibe POST con JSON {name, subject, link, datetime} y lo agrega a la primera hoja activa.
*/

function doPost(e) {
  try {
    var data = {};
    if (e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    } else if (e.parameter) {
      // fallback si envían form-urlencoded
      data = e.parameter;
    }

    var ss = SpreadsheetApp.openByUrl('https://docs.google.com/spreadsheets/d/e/2PACX-1vRSzLogq8JGSLo-Z9UvsEMcr4SlcYjcQDUZCqUX5V-UT7iugGcZUfcqhWrfQud38lj_7NikaOkXydUJ/pubhtml'.replace('/pubhtml','/edit'));
    var sheet = ss.getSheets()[0];
    // Append row [Nombre, Materia, Enlace, FechaHora]
    sheet.appendRow([data.name || '', data.subject || '', data.link || '', data.datetime || '']);
    
    return ContentService.createTextOutput(JSON.stringify({status: 'ok'})).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({status: 'error', message: err.message})).setMimeType(ContentService.MimeType.JSON);
  }
}
