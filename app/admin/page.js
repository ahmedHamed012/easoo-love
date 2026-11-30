'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import './admin.css';

const api = (url, opts = {}) =>
  fetch(url, { cache: 'no-store', ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });

// Shrinks big phone photos so uploads are fast and stay under Vercel's 4.5MB request limit.
async function compress(file, max = 1600) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('compress failed'))), 'image/jpeg', 0.86));
}

function Login({ onDone }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const r = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: pw }) });
    setBusy(false);
    if (r.ok) onDone();
    else setErr('Wrong password');
  };
  return (
    <div className="adm">
      <form className="card login" onSubmit={submit}>
        <h2>Dashboard login</h2>
        <label>
          Password
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="save" disabled={busy || !pw}>Enter</button>
      </form>
    </div>
  );
}

export default function Admin() {
  const [cfg, setCfg] = useState(null);
  const [authed, setAuthed] = useState(null);
  const [progress, setProgress] = useState('');
  const [over, setOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const fileRef = useRef(null);

  const flash = (m) => {
    setToast(m);
    setTimeout(() => setToast(''), 2600);
  };

  const load = useCallback(async () => {
    const r = await api('/api/admin/config');
    if (r.status === 401) return setAuthed(false);
    setCfg(await r.json());
    setAuthed(true);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const put = async (body) => {
    const r = await api('/api/admin/config', { method: 'PUT', body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Save failed (server error ${r.status}) – check the Blob store is connected and redeploy`);
    setCfg(j);
    return j;
  };

  const upload = async (files) => {
    const list = [...files].filter((f) => f.type.startsWith('image/'));
    if (!list.length) return flash('Please choose image files');
    let ok = 0;
    for (let i = 0; i < list.length; i++) {
      setProgress(`Uploading ${i + 1} of ${list.length}…`);
      try {
        const blob = await compress(list[i]);
        const fd = new FormData();
        fd.append('file', blob, 'photo.jpg');
        const r = await fetch('/api/admin/photos', { method: 'POST', body: fd });
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          throw new Error(j.error || `Upload failed (server error ${r.status}) – check storage is connected`);
        }
        ok++;
      } catch (e) {
        flash(`${list[i].name}: ${e.message}`);
      }
    }
    setProgress('');
    await load();
    if (ok) flash(`Added ${ok} photo${ok > 1 ? 's' : ''} ✓`);
  };

  const move = async (i, dir) => {
    const ids = cfg.photos.map((p) => p.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await put({ order: ids });
  };

  const remove = async (p) => {
    if (!confirm('Delete this photo?')) return;
    await api('/api/admin/photos', { method: 'DELETE', body: JSON.stringify({ id: p.id }) });
    await load();
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { title, subtitle, hint, passcode, messageTitle, message } = cfg;
      await put({ title, subtitle, hint, passcode, messageTitle, message });
      flash('Saved ✓');
    } catch (err) {
      flash(err.message);
    }
    setSaving(false);
  };

  const set = (k) => (e) => setCfg({ ...cfg, [k]: e.target.value });

  if (authed === null) return <div className="adm" />;
  if (!authed) return <Login onDone={load} />;

  return (
    <div className="adm">
      <div className="adm-wrap">
        <div className="top">
          <h1>💗 Birthday Dashboard</h1>
          <div className="links">
            <a href="/" target="_blank" rel="noreferrer">Preview site ↗</a>
            <button
              className="ghost"
              onClick={async () => {
                await api('/api/admin/logout', { method: 'POST' });
                setAuthed(false);
              }}
            >
              Log out
            </button>
          </div>
        </div>

        <section className="card">
          <h2>PHOTOS ({cfg.photos.length})</h2>
          <div
            className={`drop ${over ? 'over' : ''}`}
            onClick={() => fileRef.current.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              upload(e.dataTransfer.files);
            }}
          >
            <b>＋ Upload her photos</b>
            <span>Click or drag &amp; drop — you can pick many at once</span>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
          </div>
          {progress && <p className="progress">{progress}</p>}

          {cfg.photos.length === 0 ? (
            <p className="empty-note">No photos yet. They appear in the gallery in the order shown here.</p>
          ) : (
            <div className="grid">
              {cfg.photos.map((p, i) => {
                const isProfile = (cfg.profileUrl || cfg.photos[0]?.url) === p.url;
                return (
                  <div className={`tile ${isProfile ? 'is-profile' : ''}`} key={p.id}>
                    <img src={p.url} alt="" />
                    <span className="num">{i + 1}</span>
                    {isProfile && <span className="badge">Profile</span>}
                    <div className="acts">
                      <button title="Move earlier" onClick={() => move(i, -1)} disabled={i === 0}>←</button>
                      <button title="Use as the lock-screen picture" onClick={() => put({ profileUrl: p.url }).then(() => flash('Profile picture set ✓'))}>★</button>
                      <button title="Delete" onClick={() => remove(p)}>🗑</button>
                      <button title="Move later" onClick={() => move(i, 1)} disabled={i === cfg.photos.length - 1}>→</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <form className="card" onSubmit={saveSettings}>
          <h2>TEXT &amp; PASSCODE</h2>
          <div className="two">
            <label>
              Passcode (digits only)
              <input value={cfg.passcode} onChange={set('passcode')} inputMode="numeric" maxLength={8} />
            </label>
            <label>
              Passcode hint (shown when she taps the picture)
              <input value={cfg.hint} onChange={set('hint')} />
            </label>
          </div>
          <div className="two">
            <label>
              Big title
              <input value={cfg.title} onChange={set('title')} />
            </label>
            <label>
              Line under the title
              <input value={cfg.subtitle} onChange={set('subtitle')} />
            </label>
          </div>
          <label>
            Message heading
            <input value={cfg.messageTitle} onChange={set('messageTitle')} />
          </label>
          <label>
            Your message to her
            <textarea value={cfg.message} onChange={set('message')} />
          </label>
          <button className="save" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        </form>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
