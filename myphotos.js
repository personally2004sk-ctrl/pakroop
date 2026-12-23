// "รูปของฉัน": รูปเก็บใน IndexedDB ของเบราว์เซอร์นี้เท่านั้น ไม่อัปโหลดขึ้นเซิร์ฟเวอร์
(() => {
  const open = () => new Promise((ok, fail) => {
    const r = indexedDB.open('pakroop-private', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos', { autoIncrement: true });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  const run = async (mode, fn) => {
    const db = await open();
    return new Promise((ok, fail) => {
      const tx = db.transaction('photos', mode);
      const out = fn(tx.objectStore('photos'));
      tx.oncomplete = () => { db.close(); ok(out); };
      tx.onerror = tx.onabort = () => { db.close(); fail(tx.error); };
    });
  };
  const el = (tag, css, text) => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    if (text) e.textContent = text;
    return e;
  };
  const btn = 'font:inherit;padding:10px 14px;border:1px solid #888;border-radius:8px;background:#fff;color:#111;cursor:pointer;text-decoration:none';

  const openBtn = el('button', btn + ';position:fixed;right:16px;bottom:16px;z-index:9998', 'รูปของฉัน');
  const panel = el('div', 'position:fixed;inset:0;z-index:9999;background:#fff;color:#111;overflow:auto;padding:16px;display:none');
  const bar = el('div', 'display:flex;gap:8px;flex-wrap:wrap');
  const add = el('button', btn, 'เพิ่มรูป');
  const close = el('button', btn, 'ปิด');
  const input = el('input', 'display:none');
  input.type = 'file'; input.accept = 'image/*'; input.multiple = true;
  const note = el('p', '', 'รูปเก็บไว้ในเบราว์เซอร์นี้เท่านั้น ถ้าล้างข้อมูลเว็บ รูปจะหาย ควรเก็บไฟล์ต้นฉบับไว้ด้วย');
  const grid = el('div', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px');
  bar.append(add, close, input);
  panel.append(bar, note, grid);
  document.body.append(openBtn, panel);

  let urls = [];
  async function render() {
    const items = [];
    await run('readonly', s => {
      s.openCursor().onsuccess = e => {
        const c = e.target.result;
        if (c) { items.push([c.key, c.value]); c.continue(); }
      };
    });
    urls.forEach(URL.revokeObjectURL); urls = [];
    grid.replaceChildren();
    if (!items.length) grid.textContent = 'ยังไม่มีรูป กด “เพิ่มรูป” เพื่อเลือกจากเครื่อง';
    for (const [key, file] of items.reverse()) {
      const url = URL.createObjectURL(file); urls.push(url);
      const card = el('div', 'display:flex;flex-direction:column;gap:6px');
      const img = el('img', 'width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px');
      img.src = url; img.alt = file.name;
      const save = el('a', btn, 'ดาวน์โหลด');
      save.href = url; save.download = file.name;
      const del = el('button', btn, 'ลบ');
      del.onclick = async () => {
        if (!confirm('ลบรูปนี้?')) return;
        await run('readwrite', s => s.delete(key));
        render();
      };
      card.append(img, save, del);
      grid.append(card);
    }
  }
  const failed = () => alert('บันทึกหรือเปิดรูปไม่ได้ พื้นที่อาจเต็ม หรืออยู่ในโหมดไม่ระบุตัวตน');
  openBtn.onclick = () => { panel.style.display = 'block'; render().catch(failed); };
  close.onclick = () => { panel.style.display = 'none'; };
  add.onclick = () => input.click();
  input.onchange = async () => {
    try {
      const files = [...input.files];
      await run('readwrite', s => files.forEach(f => s.add(f)));
      await navigator.storage?.persist?.();
      await render();
    } catch { failed(); }
    input.value = '';
  };
})();
