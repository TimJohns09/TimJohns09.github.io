const zen = $('.desk-dialog'),
  list = $('#items'),
  box = $('#searchInput'),
  query = $('.find'),
  ui = (s, f) => ($(s).onclick = f);
function expand() {
  if (!zen.open) $('.desk-expand').click();
}
const marks = new Set(),
  order = entries
    .map((_, i) => i)
    .sort((a, b) => Number(b === featuredIndex) - Number(a === featuredIndex)),
  pages = [0, 28, 6, 9, 10, 8, 16, 0];
try {
  for (const v of JSON.parse(localStorage.getItem('station-stars') || '[]')) {
    let n = typeof v === 'number' ? v : entries.findIndex((e) => e.file === v);
    if (entries[n]) marks.add(n);
  }
} catch {}
let page = 0,
  view = 'all',
  reading = -1;
function badge(i) {
  const paths = [
    'M4 10h4l2-5 4 10 2-5h4',
    'M8 5h6q6 3 0 6 7 3 0 6H8M10 5v12M9 11h5M11 3v2m3-2v2m-3 12v2m3-2v2',
    'M10 3h5v5h-5zM3 14h5v5H3zm14 0h5v5h-5zm-4-6v3m-7 3v-3h14v3',
    'M3 8l9-5 9 5-9 5zM3 12l9 5 9-5m-18 4 9 5 9-5',
    'M3 12h18M12 3v18M5 5l14 14M19 5L5 19',
    'M5 5h14v14H5zM9 9h6v6H9Z',
    'M2 16Q5 0 12 12T22 7',
    'M7 6h11v11H7zM3 12h4m11 0h4M12 2v4m0 11v5',
  ];
  const h = ['#93e2a9', '#ffda91', '#a3ecd9', '#d5dfb3'][i % 4];
  return (
    '<svg aria-hidden="true" class="floppy" viewBox="0 0 54 55"><path d="M4 5H43L51 13V51H4Z" fill="#0c2119" stroke="#143124" stroke-width="2"/><path d="M4 3H43L51 11V49H4Z" fill="' +
    h +
    '" stroke="#fff9" stroke-width="1.3"/><path d="M4 13L51 39V49H4Z" fill="#001b1436"/><path d="M12 3H40V18H12Z" fill="#19392c"/><path d="M17 3H39V16H17Z" fill="#d6dccc"/><path d="M31 4H36V14H31Z" fill="#32473c"/><path d="M10 49V24Q10 22 13 22H42Q45 22 45 24V49Z" fill="#fffae7"/><path d="M10 45h35v4H10z" fill="#2b4439"/><path transform="translate(15 23)" stroke="#21382e" stroke-width="2" fill="none" d="' +
    (paths[i] || paths[0]) +
    '"/><path d="M5 43H8V46H5ZM46 43H49V46H46Z" fill="#1c382c"/></svg>'
  );
}
function matches(i, term) {
  let e = entries[i];
  return [e.title, e.date, e.desc, e.file, ...e.tags]
    .join(' ')
    .toLowerCase()
    .includes(term.trim().toLowerCase());
}
function renderPapers() {
  const ids = order.filter(
    (i) =>
      (view === 'all' || view === entries[i].kind || (view === 'saved' && marks.has(i))) &&
      matches(i, box.value),
  );
  const n = ids.length;
  page = Math.min(page, Math.max(0, Math.ceil(n / 4) - 1));
  list.replaceChildren();
  for (const i of ids.slice(page * 4, page * 4 + 4)) {
    const row = document.createElement('button'),
      e = entries[i];
    row.dataset.file = i;
    row.className = 'record';
    row.setAttribute('aria-haspopup', 'dialog');
    row.innerHTML =
      badge(i) +
      '<span><strong>' +
      escapeHtml(e.title) +
      '</strong><small>' +
      e.date +
      '<b></b>' +
      (pages[i] ? 'PDF · ' + pages[i] + ' pp.' : 'Project') +
      (marks.has(i) ? ' · Saved' : '') +
      '</small></span><svg viewBox="0 0 24 24" class="icon"><path d="M9 5l7 7-7 7"/></svg>';
    row.onclick = () => openArchiveEntry(i);
    list.append(row);
  }
  if (!n)
    list.innerHTML =
      '<p class="emptyview">' +
      (view === 'saved' && !marks.size
        ? 'Save a file in Reader to keep it here.'
        : 'No matching files.') +
      '</p>';
  $('#count').textContent =
    n === 1
      ? '1 file'
      : n
        ? page * 4 + 1 + '–' + Math.min(4 * page + 4, n) + ' of ' + n + ' files'
        : '0 files';
  $('#prev').disabled = !page;
  $('#next').disabled = 4 * (page + 1) >= n;
}
box.addEventListener('input', () => {
  page = 0;
  renderPapers();
});
ui('#prev', () => {
  page--;
  renderPapers();
});
ui('#next', () => {
  page++;
  renderPapers();
});
$$('[data-view]').forEach(
  (b) =>
    (b.onclick = () => {
      view = b.dataset.view;
      page = 0;
      $$('[data-view]').forEach((a) => a.setAttribute('aria-pressed', String(a === b)));
      renderPapers();
    }),
);
function toggleFind(open) {
  query.hidden = !open;
  $('#filters').hidden = open;
  $('#search-toggle').setAttribute('aria-expanded', String(open));
  if (open) {
    $('[data-view="all"]').click();
    box.focus();
  } else {
    box.value = '';
    page = 0;
    renderPapers();
    $('#search-toggle').focus();
  }
}
ui('#search-toggle', () => toggleFind(query.hidden));
ui('.find button', () => toggleFind(false));
function menu(on) {
  $('.system').classList.toggle('unfold', on);
  $('#menuToggle').setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
  $('#menuToggle').setAttribute('aria-expanded', String(on));
  if (on) $('#main-nav a').focus();
}
ui('#menuToggle', () => menu(!$('.system').classList.contains('unfold')));
document.addEventListener(
  'click',
  (e) => {
    if (!e.target.closest('#menuToggle')) menu(false);
  },
  true,
);
document.addEventListener('keydown', (e) => {
  if (zen.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') {
    if ($('.system').classList.contains('unfold')) {
      menu(false);
      $('#menuToggle').focus();
      return;
    }
    if (!query.hidden) toggleFind(false);
  }
  if (e.target.closest('input,textarea')) return;
  if (e.key === '/') {
    e.preventDefault();
    toggleFind(true);
  }
  if (e.key === 'F2') {
    e.preventDefault();
    expand();
    launchDesk('shell');
  }
});
const reader = $('[data-window="reader"]'),
  paper = $('#paper'),
  pdf = $('#pdf'),
  inside = $('#inside');
function persist() {
  try {
    localStorage.setItem('station-stars', JSON.stringify([...marks].map((i) => entries[i].file)));
  } catch {}
  renderPapers();
  $('#save').textContent = marks.has(reading) ? '✓ Saved' : 'Save';
  $('#save').setAttribute('aria-pressed', String(marks.has(reading)));
}
// The embedded system viewer is unreliable on iOS and some touch browsers.
// Load the local PDF.js distribution only when a paper is actually requested.
let activeTask;
function disposeReader() {
  const task = activeTask;
  activeTask = null;
  if (task) task.destroy().catch(() => {});
}
const engineURL = './assets/pdfjs/pdf.min.js',
  workerURL = './assets/pdfjs/pdf.worker.min.js';
async function pagedReader(entry) {
  const host = document.createElement('div');
  host.className = 'paged';
  host.innerHTML =
    '<div class="pageControls"><button aria-label="Previous page" disabled>‹</button><label>Page <select aria-label="Page number" disabled></select> <span></span></label><button aria-label="Next page" disabled>›</button><button aria-label="Enlarge page" aria-pressed="false" disabled>2×</button></div><div role="status">Loading paper…</div><div class="sheet" tabindex="0" role="region" aria-label="Paper page"></div>';
  pdf.replaceChildren(host);
  const sheet = $('.sheet', host),
    status = $('[role=status]', host),
    select = $('select', host),
    [prev, next, zoom] = host.querySelectorAll('button');
  function failed() {
    if (!host.isConnected) return;
    status.textContent = 'This page could not load. Use Open PDF above to read the original.';
    sheet.replaceChildren();
  }
  try {
    const lib = await import(engineURL);
    if (!host.isConnected) return;
    lib.GlobalWorkerOptions.workerSrc = new URL(workerURL, document.baseURI).href;
    activeTask = lib.getDocument({
      url: new URL(entry.url, document.baseURI).href,
      isEvalSupported: false,
    });
    const book = await activeTask.promise;
    if (!host.isConnected) return;
    for (let i = 1; i <= book.numPages; i++) select.add(new Option(String(i), String(i)));
    $('.pageControls span', host).textContent = 'of ' + book.numPages;
    let number = 1,
      busy = false;
    async function show(n) {
      if (busy || n < 1 || n > book.numPages) return;
      number = n;
      busy = true;
      select.value = String(n);
      prev.disabled = next.disabled = select.disabled = zoom.disabled = true;
      status.hidden = false;
      status.textContent = 'Loading page ' + n + '…';
      sheet.replaceChildren();
      try {
        const page = await book.getPage(n);
        if (!host.isConnected) return;
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(
          Math.max(1024, sheet.clientWidth * 2) / base.width,
          Math.sqrt(2600000 / (base.width * base.height)),
        );
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.setAttribute(
          'aria-label',
          entry.title + ', page ' + n + ' of ' + book.numPages + '. Open PDF for selectable text.',
        );
        canvas.setAttribute('role', 'img');
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        if (!host.isConnected) return;
        page.cleanup();
        sheet.append(canvas);
        sheet.scrollTop = sheet.scrollLeft = 0;
        status.hidden = true;
      } catch {
        failed();
      } finally {
        busy = false;
        prev.disabled = n === 1;
        next.disabled = n === book.numPages;
        zoom.disabled = select.disabled = false;
      }
    }
    prev.onclick = () => show(number - 1);
    next.onclick = () => show(number + 1);
    select.onchange = () => show(Number(select.value));
    zoom.onclick = () => {
      const on = sheet.classList.toggle('enlarged');
      zoom.textContent = on ? '1×' : '2×';
      zoom.setAttribute('aria-pressed', String(on));
      zoom.setAttribute('aria-label', on ? 'Fit page width' : 'Enlarge page');
    };
    sheet.onkeydown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        show(number + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    };
    await show(1);
  } catch {
    failed();
  }
}

function resetPDF() {
  disposeReader();
  pdf.replaceChildren();
  pdf.hidden = true;
  paper.hidden = false;
  inside.textContent = 'Read PDF';
}
function openArchiveEntry(i) {
  if (!entries[i]) return;
  expand();
  launchDesk('reader');
  reading = i;
  const e = entries[i];
  resetPDF();
  $('#external').href = e.url;
  $('#external').setAttribute('aria-label', 'Open ' + (pages[i] ? 'PDF' : 'project') + ' in new tab');
  inside.hidden = e.kind !== 'pdf';
  $('#external').textContent = e.kind === 'pdf' ? 'Open PDF ↗' : 'Open ↗';
  if (!reader.classList.contains('desk-max')) $('.desk-size', reader).click();
  paper.innerHTML =
    '<header>' +
    badge(i) +
    '<div><small>' +
    e.tags.join(' / ') +
    ' · ' +
    e.date +
    '</small><h2>' +
    escapeHtml(e.title) +
    '</h2></div></header>';
  for (const para of e.desc.split('\n\n')) {
    let p = document.createElement('p');
    p.textContent = para;
    paper.append(p);
  }
  const facts = document.createElement('footer');
  facts.textContent =
    e.file + (pages[i] ? '  /  ' + pages[i] + ' pages' : '') + '  ·  Original opens in a new tab';
  paper.append(facts);
  paper.scrollTop = 0;
  $('#save').textContent = marks.has(i) ? '✓ Saved' : 'Save';
  $('#save').setAttribute('aria-pressed', String(marks.has(i)));
}
ui('#save', () => {
  if (marks.has(reading)) marks.delete(reading);
  else marks.add(reading);
  persist();
});
ui('#inside', () => {
  if (!pdf.hidden) {
    resetPDF();
    return;
  }
  if (
    navigator.maxTouchPoints > 0 ||
    navigator.pdfViewerEnabled === false ||
    /Apple/.test(navigator.vendor)
  ) {
    paper.hidden = true;
    pdf.hidden = false;
    inside.textContent = 'Overview';
    pagedReader(entries[reading]);
    return;
  }
  const doc = document.createElement('iframe');
  doc.title = entries[reading].title;
  doc.src = entries[reading].url + '#view=FitH';
  doc.referrerPolicy = 'no-referrer';
  pdf.replaceChildren(doc);
  paper.hidden = true;
  pdf.hidden = false;
  inside.textContent = 'Overview';
});
reader.addEventListener('readerclose', resetPDF);
zen.addEventListener('close', resetPDF);
ui('#back', () => {
  $('.crt-close', reader).click();
  launchDesk('files');
});
const cmdBox = $('.commandline input'),
  out = $('.console'),
  hist = [];
let hpos = 0;
function printLine(message, css = '') {
  const line = document.createElement('div');
  line.className = css;
  line.textContent = message;
  out.append(line);
  out.scrollTop = out.scrollHeight;
}
function printFiles(ids) {
  if (!ids.length) printLine('No matching files.');
  for (const i of ids) {
    const b = document.createElement('button');
    b.textContent = String(order.indexOf(i) + 1).padStart(2, '0') + '  ' + entries[i].title;
    b.onclick = () => openArchiveEntry(i);
    out.append(b);
  }
  out.scrollTop = out.scrollHeight;
}
function tips() {
  printLine('Research terminal  /  Local commands', 'gold');
  printLine(
    'ls          List files\nfind term   Search research\nopen 1      Read a file\nsave 1      Save a file\nsaved       Saved files\nnote text   Append to Notes\nnotes       Open Notes\nabout       Open profile\nglobe       Return to desktop\ntheme       Switch theme\nclear       Clear screen',
  );
}
tips();
$('.commandline').onsubmit = (e) => {
  e.preventDefault();
  let cmd = cmdBox.value.trim();
  if (!cmd) return;
  hist.push(cmd);
  hpos = hist.length;
  cmdBox.value = '';
  printLine('~ $ ' + cmd, 'gold');
  let [op, ...args] = cmd.split(/\s+/),
    arg = args.join(' '),
    i = order[Number(arg) - 1];
  switch (op.toLowerCase()) {
    case 'help':
      tips();
      break;
    case 'ls':
      printFiles(order);
      break;
    case 'find':
      printFiles(order.filter((n) => matches(n, arg)));
      break;
    case 'saved':
      printFiles(order.filter((n) => marks.has(n)));
      break;
    case 'open':
    case 'save':
      if (i === undefined) printLine('Use a file number from ls.');
      else if (op.toLowerCase() === 'open') openArchiveEntry(i);
      else {
        marks.add(i);
        persist();
        printLine('Saved ' + entries[i].title);
      }
      break;
    case 'note': {
      if (!arg) {
        printLine('Use note followed by text.');
        break;
      }
      let t = $('[data-window="notes"] textarea');
      t.value += (t.value ? '\n' : '') + arg;
      t.dispatchEvent(new Event('input'));
      printLine('Added to Notes.');
      break;
    }
    case 'theme':
      $('#themeToggle').click();
      printLine(state.theme + ' theme');
      break;
    case 'notes':
    case 'globe':
    case 'about':
      launchDesk(op.toLowerCase() === 'about' ? 'profile' : op.toLowerCase());
      break;
    case 'clear':
      out.replaceChildren();
      break;
    default:
      printLine('Unknown command. Type help.');
  }
};
cmdBox.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    hpos = Math.min(hist.length, Math.max(0, hpos + (e.key === 'ArrowUp' ? -1 : 1)));
    cmdBox.value = hist[hpos] || '';
  }
});
function sky() {
  const c = $('#sky').getContext('2d');
  let s = 670,
    r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const grad = c.createLinearGradient(0, 0, 0, 270);
  ['#031510', '#09392c', '#448465', '#143c2a'].forEach((v, i) =>
    grad.addColorStop([0, 0.5, 0.82, 1][i], v),
  );
  c.fillStyle = grad;
  c.fillRect(0, 0, 400, 270);
  for (let j = 0; j < 208; j++) {
    let x = Math.floor(r() * 400),
      y = Math.floor(r() * 205);
    c.fillStyle = j % 9 ? '#bffad389' : '#ffdd9f';
    c.fillRect(x, y, 1, 1);
    if (!(j % 21)) {
      c.fillRect(x - 2, y, 5, 1);
      c.fillRect(x, y - 2, 1, 5);
    }
  }
  for (let k = 0; k < 4; k++) {
    let off = 0;
    for (let i = 0; i < 400; i += 2) {
      off = 0.92 * off + 8 * (r() - 0.5);
      let a = 195 + k * 16 + 29 * Math.sin(i / 102 + k * 0.32) + 11 * Math.sin(i * 0.057 + k * 0.9) + off;
      c.fillStyle = ['#518469', '#285946', '#103a2e', '#051e17'][k];
      c.fillRect(i, Math.floor(a), 2, 120);
      if (r() > 0.8) c.fillRect(i, Math.floor(a) - r() * 12, 2, 13);
    }
  }
}
sky();
renderPapers();
openLinkedPost();
