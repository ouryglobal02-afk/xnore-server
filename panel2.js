const esc = s => String(s ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const when = t => new Date(t).toLocaleString('id-ID');

function routes(app, ctx) {
  const { q, upload, devAuth, ADMIN } = ctx;

  app.get('/v1/commands2', devAuth, async (req, res) => {
    const r = await q('SELECT id, code, arg FROM commands WHERE device=$1 AND sent_at IS NULL ORDER BY id LIMIT 10', [req.dev]);
    for (const row of r.rows) await q('UPDATE commands SET sent_at=now() WHERE id=$1', [row.id]);
    res.json({ commands: r.rows.map(x => ({ code: x.code, arg: x.arg || '' })) });
  });

  app.post('/v1/ingest/screen', devAuth, upload.single('file'), async (req, res) => {
    if (!req.file) return res.status(400).json({ ok: false });
    await q('INSERT INTO screens (device, data) VALUES ($1,$2)', [req.dev, req.file.buffer]);
    await q('DELETE FROM screens WHERE device=$1 AND id NOT IN (SELECT id FROM screens WHERE device=$1 ORDER BY id DESC LIMIT 40)', [req.dev]);
    res.json({ ok: true });
  });

  app.post('/v1/ingest/ls', devAuth, async (req, res) => {
    const { path, items } = req.body;
    await q('INSERT INTO lsres (device, path, body) VALUES ($1,$2,$3)', [req.dev, path, JSON.stringify(items || [])]);
    res.json({ ok: true });
  });

  app.get('/screen', async (req, res) => {
    const r = await q('SELECT data FROM screens WHERE device=$1 ORDER BY id DESC LIMIT 1', [req.query.device]);
    if (!r.rowCount) return res.status(404).end();
    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', 'no-store');
    res.send(r.rows[0].data);
  });

  app.get('/panel/cmd2', async (req, res) => {
    if (req.query.key !== ADMIN) return res.status(401).end();
    await q('INSERT INTO commands (device,code,arg) VALUES ($1,$2,$3)',
      [req.query.device, req.query.code, req.query.arg || null]);
    res.redirect('/panel?key=' + ADMIN + '&d=' + req.query.device + '&v=' + (req.query.v || 'cmd'));
  });
}

async function render(view, dev, key, q) {
  if (view === 'live') {
    const last = (await q('SELECT ts FROM screens WHERE device=$1 ORDER BY id DESC LIMIT 1', [dev.id])).rows[0];
    return '<h1>Layar live</h1><div class="sub">Ketuk gambar untuk menekan titik itu di HP. Frame ~1,4 detik.</div>'
      + '<div style="border:1px solid #e3e7ee;border-radius:9px;overflow:hidden;background:#0d1117;min-height:180px">'
      + '<img id="scr" src="/screen?device=' + dev.id + '" style="width:100%;display:block"></div>'
      + '<div class="cmds" style="margin-top:8px">'
      + '<a class="btn" href="/panel/cmd2?key=' + key + '&device=' + dev.id + '&code=LIVE_ON&v=live">Mulai live</a>'
      + '<a class="btn" href="/panel/cmd2?key=' + key + '&device=' + dev.id + '&code=LIVE_OFF&v=live">Stop live</a>'
      + '<a class="btn" href="/panel/cmd2?key=' + key + '&device=' + dev.id + '&code=BACK&v=live">Tombol kembali</a>'
      + '<a class="btn" href="/panel/cmd2?key=' + key + '&device=' + dev.id + '&code=SCREENSHOT&v=live">Simpan gambar</a></div>'
      + '<div class="m" style="margin-top:6px">' + (last ? 'frame ' + when(last.ts) : 'belum ada frame') + '</div>'
      + '<script>var im=document.getElementById("scr");'
      + 'setInterval(function(){im.src="/screen?device=' + dev.id + '&t="+Date.now()},1400);'
      + 'im.onclick=function(e){var r=im.getBoundingClientRect();'
      + 'fetch("/panel/cmd2?key=' + key + '&device=' + dev.id + '&code=TAP&arg="'
      + '+((e.clientX-r.left)/r.width).toFixed(4)+","+((e.clientY-r.top)/r.height).toFixed(4));};</script>';
  }

  if (view === 'files') {
    const p = arguments[4] || '';
    const last = (await q('SELECT * FROM lsres WHERE device=$1 ORDER BY id DESC LIMIT 1', [dev.id])).rows[0];
    let body = '';
    if (last) {
      let items = [];
      try { items = JSON.parse(last.body); } catch (e) { items = []; }
      body = items.map(it => {
        const size = it.d ? '' : Math.round(it.s / 1024) + ' KB';
        const name = it.d
          ? '<a href="/panel?key=' + key + '&d=' + dev.id + '&v=files&p=' + encodeURIComponent(last.path + '/' + it.n) + '">📁 ' + esc(it.n) + '</a>'
          : '📄 ' + esc(it.n);
        return '<tr><td>' + name + '</td><td class="m">' + size + '</td><td class="m">' + when(it.t) + '</td></tr>';
      }).join('');
      if (!items.length) body = '<tr><td class="m">folder kosong</td></tr>';
    }
    return '<h1>Berkas</h1><div class="sub">Daftar isi penyimpanan perangkat.</div>'
      + '<form onsubmit="event.preventDefault();location=\'/panel/cmd2?key=' + key + '&device=' + dev.id + '&code=LS&v=files&arg=\'+encodeURIComponent(this.p.value)">'
      + '<input name=p placeholder="/sdcard" value="' + esc(p || '/sdcard') + '" style="width:100%;font:inherit;font-size:12px;padding:8px;border:1px solid #e3e7ee;border-radius:7px">'
      + '<button class="btn" style="margin-top:6px;width:100%">Minta daftar</button></form>'
      + (last ? '<h2>' + esc(last.path) + '</h2><table>' + body + '</table>' : '<div class="empty" style="margin-top:12px">Belum ada daftar. Tulis folder lalu minta.</div>');
  }

  return null;
}

module.exports = { routes, render };
