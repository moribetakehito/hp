const endpoint = 'https://gcrmmpqynnhklicnqokr.supabase.co/functions/v1/memo-tree-public-visits';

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
if (timeline) {
  const frameUrl = new URL(timeline.src);
  if (!frameUrl.hash && location.hash.startsWith('#note=')) {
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
