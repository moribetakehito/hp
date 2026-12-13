const endpoint = 'https://gcrmmpqynnhklicnqokr.supabase.co/functions/v1/memo-tree-public-visits';
const noteIdsURL = 'https://moribetakehito.github.io/memo-tree-pages/note-ids.json';
const timelinePath = '/memotree/';
const isNoteId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,160}$/.test(id) && id.toLowerCase() !== 'admin';

async function request(method) {
  const response = await fetch(endpoint, {
    method,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    keepalive: method === 'POST',
  });
  if (!response.ok) throw new Error('アクセス集計を取得できませんでした。');
  return response;
}

const timeline = document.getElementById('timeline');
const missingPage = document.getElementById('memo-route-status');
if (missingPage) {
  const id = /^\/memotree\/([^/]+)\/?$/.exec(location.pathname)?.[1];
  if (isNoteId(id)) {
    const back = document.getElementById('memo-route-back');
    back.href = timelinePath;
    back.textContent = '公開タイムラインへ';
    missingPage.textContent = '公開メモを確認しています…';
    try {
      const idsUrl = new URL(noteIdsURL);
      idsUrl.searchParams.set('at', String(Date.now()));
      const result = await fetch(idsUrl, {cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(8000)});
      if (!result.ok) throw new Error();
      const ids = await result.json();
      if (!Array.isArray(ids)) throw new Error();
      if (ids.includes(id)) {
        const params = new URLSearchParams(location.search);
        params.set('note',id);
        location.replace(timelinePath + '?' + params.toString());
      } else {
        missingPage.textContent = '公開中のメモが見つかりません';
      }
    } catch {
      missingPage.textContent = 'メモの公開状況を確認できませんでした';
    }
  }
} else if (timeline) {
  const frameUrl = new URL(timeline.src);
  const pageUrl = new URL(location.href);
  const note = pageUrl.pathname === timelinePath ? pageUrl.searchParams.get('note') : null;
  if (!frameUrl.hash && isNoteId(note)) {
    frameUrl.searchParams.set('at', String(Date.now()));
    frameUrl.hash = new URLSearchParams({note}).toString();
    timeline.src = frameUrl.href;
    pageUrl.pathname = timelinePath + note;
    pageUrl.searchParams.delete('note');
    pageUrl.hash = '';
    history.replaceState(history.state, '', pageUrl);
  } else if (!frameUrl.hash && location.hash.startsWith('#note=')) {
    frameUrl.hash = location.hash;
    timeline.src = frameUrl.href;
  }
  void request('POST').catch(() => {});
} else {
  const status = document.getElementById('status');
  const number = new Intl.NumberFormat('ja-JP');
  try {
    const response = await request('GET');
    const data = await response.json();
    if (!Array.isArray(data) || data.length !== 30 || data.some(row =>
      !/^\d{4}-\d{2}-\d{2}$/.test(row.day) || !Number.isSafeInteger(row.views) || row.views < 0)) {
      throw new Error('アクセス集計の形式を確認できませんでした。');
    }
    const sum = count => data.slice(0, count).reduce((total, row) => total + row.views, 0);
    for (const count of [1, 7, 30]) document.getElementById(`total-${count}`).textContent = number.format(sum(count));
    const max = Math.max(1, ...data.map(row => row.views));
    const rows = document.createDocumentFragment();
    for (const {day, views} of data) {
      const row = document.createElement('tr');
      const dateCell = document.createElement('th');
      dateCell.scope = 'row';
      const date = document.createElement('time');
      date.dateTime = day;
      date.textContent = day.slice(5).replace('-', '/');
      dateCell.append(date);
      const count = document.createElement('td');
      const bar = document.createElement('span');
      bar.className = 'bar';
      bar.style.width = `${100 * views / max}%`;
      bar.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = number.format(views);
      count.append(bar, label);
      row.append(dateCell, count);
      rows.append(row);
    }
    document.getElementById('daily').replaceChildren(rows);
    document.getElementById('report').hidden = false;
    status.hidden = true;
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'アクセス集計を取得できませんでした。';
  }
}
