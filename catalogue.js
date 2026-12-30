/* Vibed catalogue (cards 31/48): metadata-driven rendering, search and
   category filtering over the asset list embedded by scripts/sync-docs.py
   from database/assets.json. Broken entries render as visible errors,
   never silently dropped. Pure helpers are exported for node tests. */
'use strict';

function catalogueCategories(assets) {
  return [...new Set(assets.map(a => a && a.section).filter(Boolean))].sort();
}

function filterAssets(assets, query, category) {
  const q = (query || '').trim().toLowerCase();
  return assets.filter(a => {
    if (!a || typeof a !== 'object') return true; // broken: shown, not hidden
    if (category && a.section !== category) return false;
    if (!q) return true;
    const hay = [a.name, a.kind, a.section, a.subsection, a.desc,
      ...(a.tags || []), ...(a.states || [])].join(' ').toLowerCase();
    return q.split(/\s+/).every(term => hay.includes(term));
  });
}

function assetProblems(a) {
  if (!a || typeof a !== 'object') return ['entry is not an object'];
  const problems = [];
  for (const f of ['id', 'name', 'section', 'kind', 'desc', 'path', 'url'])
    if (!a[f]) problems.push('missing ' + f);
  return problems;
}

function truncateDesc(desc, max) {
  const d = String(desc || '');
  return d.length <= max ? d : d.slice(0, max - 1).trimEnd() + '…';
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { catalogueCategories, filterAssets, assetProblems, truncateDesc };
}

if (typeof document !== 'undefined') {
  const list = document.getElementById('catalogue-list');
  const search = document.getElementById('catalogue-search');
  const category = document.getElementById('catalogue-category');
  const count = document.getElementById('catalogue-count');
  const empty = document.getElementById('catalogue-empty');
  let assets = [];
  try {
    assets = JSON.parse(document.getElementById('catalogue-data').textContent);
    if (!Array.isArray(assets)) throw new Error('catalogue data is not a list');
  } catch (err) {
    list.innerHTML = '<li class="broken" role="alert">Catalogue failed to load: ' +
      err.message + '</li>';
    count.textContent = 'Catalogue unavailable.';
    throw err;
  }
  for (const c of catalogueCategories(assets)) {
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c; category.appendChild(opt);
  }
  function render() {
    const shown = filterAssets(assets, search.value, category.value);
    list.innerHTML = '';
    for (const a of shown) {
      const li = document.createElement('li');
      const problems = assetProblems(a);
      if (problems.length) {
        li.className = 'broken';
        li.setAttribute('role', 'alert');
        li.textContent = 'Broken catalogue entry (' + (a && a.id || 'no id') +
          '): ' + problems.join(', ');
      } else {
        const h = document.createElement('h2'); h.textContent = a.name;
        const meta = document.createElement('p'); meta.className = 'meta';
        meta.textContent = a.section + ' / ' + a.subsection + ' · ' + a.kind +
          (a.states && a.states.length ? ' · ' + a.states.join(' → ') : '');
        const desc = document.createElement('p'); desc.className = 'desc';
        desc.textContent = truncateDesc(a.desc, 280);
        const links = document.createElement('p'); links.className = 'links';
        const demo = document.createElement('a');
        demo.href = a.path + '/demo.html'; demo.textContent = 'Live demo';
        const source = document.createElement('a');
        source.href = a.url; source.textContent = 'Source';
        links.append(demo, source);
        li.append(h, meta, desc, links);
      }
      list.appendChild(li);
    }
    count.textContent = shown.length + ' of ' + assets.length + ' assets shown.';
    empty.hidden = shown.length !== 0;
  }
  search.addEventListener('input', render);
  category.addEventListener('change', render);
  render();
}
