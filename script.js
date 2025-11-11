/* Configuración - reemplaza APPS_SCRIPT_URL con la URL de tu Apps Script Web App desplegada */
const APPS_SCRIPT_URL = 'REPLACE_WITH_YOUR_APPS_SCRIPT_WEBAPP_URL'; // ejemplo: https://script.google.com/macros/s/AKfycbx.../exec
const SHEET_PUB_HTML = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRSzLogq8JGSLo-Z9UvsEMcr4SlcYjcQDUZCqUX5V-UT7iugGcZUfcqhWrfQud38lj_7NikaOkXydUJ/pubhtml';
const PASSWORD = 'example1234';

const form = document.getElementById('uploadForm');
const msgBox = document.getElementById('message');
const tableBody = document.querySelector('#worksTable tbody');
const iframeFallback = document.getElementById('iframeFallback');
const sheetIframe = document.getElementById('sheetIframe');

/* Utility: show message */
function showMessage(text, type='success'){
  msgBox.textContent = text;
  msgBox.className = 'message ' + (type === 'success' ? 'success' : 'error');
  setTimeout(()=>{ msgBox.textContent=''; msgBox.className='message'; }, 6000);
}

/* Convierte la URL pubhtml a CSV (public) */
function pubHtmlToCsvUrl(pubHtmlUrl){
  if(!pubHtmlUrl) return null;
  return pubHtmlUrl.replace('/pubhtml','/pub?output=csv');
}

/* Parse CSV simple */
function parseCSV(text){
  const lines = text.split('\n').filter(l=>l.trim()!==''); 
  const rows = lines.map(line => {
    // Split respecting quoted commas (simple)
    const cells = [];
    let cur=''; let inQuotes=false;
    for(let i=0;i<line.length;i++){
      const ch = line[i];
      if(ch==='"'){ inQuotes = !inQuotes; continue; }
      if(ch===',' && !inQuotes){ cells.push(cur); cur=''; continue; }
      cur += ch;
    }
    cells.push(cur);
    return cells.map(c=>c.trim());
  });
  return rows;
}

/* RENDER tabla desde arreglo */
function renderTable(rows){
  // Expect first row headers
  if(!rows || rows.length===0){
    tableBody.innerHTML = '<tr><td colspan="4" class="muted">No hay registros.</td></tr>';
    return;
  }
  // If header row present and has 4+ columns, try to detect columns
  const startIdx = (rows[0].length >= 3 && /nombre|materia|fecha/i.test(rows[0].join(' '))) ? 1 : 0;
  const outRows = rows.slice(startIdx);
  if(outRows.length===0){
    tableBody.innerHTML = '<tr><td colspan="4" class="muted">No hay registros.</td></tr>';
    return;
  }
  tableBody.innerHTML = '';
  outRows.reverse().forEach(r => {
    const name = r[0]||'';
    const subject = r[1]||'';
    const link = r[2]||'';
    const datetime = r[3]||'';
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${escapeHtml(name)}</td>
                    <td>${escapeHtml(subject)}</td>
                    <td>${link ? `<a href="${escapeAttr(link)}" target="_blank" rel="noopener">Abrir</a>` : ''}</td>
                    <td>${escapeHtml(datetime)}</td>`;
    tableBody.appendChild(tr);
  });
}

/* Escaping helpers */
function escapeHtml(s){ if(!s) return ''; return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }
function escapeAttr(s){ return s.replaceAll('"','%22'); }

/* Carga de datos: intenta CSV; si falla, muestra iframe fallbak */
async function loadData(){
  const csvUrl = pubHtmlToCsvUrl(SHEET_PUB_HTML);
  try{
    const res = await fetch(csvUrl);
    if(!res.ok) throw new Error('No se pudo obtener CSV');
    const text = await res.text();
    const rows = parseCSV(text);
    renderTable(rows);
    iframeFallback.hidden = true;
  }catch(err){
    console.warn('Fallo al obtener CSV, activando iframe fallback', err);
    // show iframe fallback
    sheetIframe.src = SHEET_PUB_HTML;
    iframeFallback.hidden = false;
    tableBody.innerHTML = '<tr><td colspan="4" class="muted">No fue posible cargar la tabla automáticamente. Use la vista incrustada abajo.</td></tr>';
  }
}

/* Form handler */
form.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const pwd = document.getElementById('password').value.trim();
  const studentName = document.getElementById('studentName').value.trim();
  const subject = document.getElementById('subject').value.trim();
  const workLink = document.getElementById('workLink').value.trim();

  // Validation
  if(!pwd || !studentName || !subject || !workLink){
    showMessage('Por favor complete todos los campos.', 'error');
    return;
  }
  if(pwd !== PASSWORD){
    showMessage('Contraseña incorrecta.', 'error');
    return;
  }
  if(!APPS_SCRIPT_URL || APPS_SCRIPT_URL.includes('REPLACE_WITH')){
    showMessage('La URL de Apps Script no está configurada. Abra README.txt para instrucciones.', 'error');
    return;
  }

  // Prepare payload with timestamp dd/mm/yyyy hh:mm:ss
  const now = new Date();
  const pad = n=> String(n).padStart(2,'0');
  const timestamp = `${pad(now.getDate())}/${pad(now.getMonth()+1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  const payload = {
    name: studentName,
    subject: subject,
    link: workLink,
    datetime: timestamp
  };

  try{
    document.getElementById('submitBtn').disabled = true;
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload)
    });
    const text = await res.text();
    if(!res.ok){
      throw new Error(text || 'Error al enviar');
    }
    showMessage('Trabajo subido con éxito.');
    form.reset();
    // keep password filled for convenience
    document.getElementById('password').value = PASSWORD;
    // update table after short delay to allow script to append
    setTimeout(loadData, 1500);
  }catch(err){
    console.error(err);
    showMessage('Error al enviar: '+ (err.message||err), 'error');
  }finally{
    document.getElementById('submitBtn').disabled = false;
  }
});

/* Auto load on open */
window.addEventListener('DOMContentLoaded', loadData);
