import { neon } from '@neondatabase/serverless';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual, createHmac } from 'node:crypto';

const hash = (p, s = randomBytes(16).toString('hex')) => s + ':' + scryptSync(p, s, 64).toString('hex');
const sign = (x, secret) => createHmac('sha256', secret).update(x).digest('hex');
const equal = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

const DEFAULT_PERMS = {
  plus: ['orders_process', 'orders_pos', 'orders_report', 'menu_crud', 'stock_crud', 'category_crud', 'store_settings', 'users_manage', 'audit_view'],
  cashier: ['orders_process', 'orders_pos', 'orders_report'],
  inventory: ['stock_crud', 'menu_crud', 'category_crud', 'orders_report']
};

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }
  });
}

function getCookie(req, name) {
  const raw = req.headers.get('cookie') || '';
  const m = raw.match(new RegExp('(?:^|; )' + name + '=([^;]+)'));
  return m ? m[1] : null;
}

function parseDevice(ua = '') {
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Perangkat';
  return `${browser} · ${os}`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    try {
      if (!env.DATABASE_URL || !(env.SESSION_SECRET?.length >= 32)) {
        return json({ error: 'Konfigurasi server belum lengkap' }, 500);
      }

      const sql = neon(env.DATABASE_URL);
      const q = async (s, p = []) => ({ rows: await sql.query(s, p) });
      const a = url.searchParams.get('action');

      let u = null;
      const t = getCookie(request, 'em_session');
      if (t) {
        const [v, s] = t.split('.');
        if (v && s && equal(sign(v, env.SESSION_SECRET), s)) {
          const d = JSON.parse(Buffer.from(v, 'base64url').toString('utf8'));
          if (d.exp > Date.now() && d.sid) {
            const row = (await q('SELECT phone,name,role,permissions,session_id FROM em_users WHERE phone=$1 AND active', [d.phone])).rows[0];
            if (row && row.session_id === d.sid) {
              u = row;
            }
          }
        }
      }

      const hasPerm = (perm) => {
        if (!u) return false;
        if (u.role === 'plus') return true;
        const perms = Array.isArray(u.permissions) && u.permissions.length ? u.permissions : (DEFAULT_PERMS[u.role] || []);
        return perms.includes(perm);
      };
      const needAuth = () => { if (!u) throw Error('Silakan login terlebih dahulu'); };
      const needPerm = (perm) => {
        needAuth();
        if (!hasPerm(perm)) throw Error('Akses ditolak untuk modul ini');
      };
      const audit = (action, detail) => q('INSERT INTO em_audit(actor,action,detail) VALUES($1,$2,$3)', [u.phone, action, JSON.stringify(detail)]);

      const loadSettings = async () => {
        const rows = (await q('SELECT key,value FROM em_settings')).rows;
        const obj = {};
        for (const r of rows) obj[r.key] = r.value;
        return obj;
      };

      if (request.method === 'GET' && a === 'catalog') {
        const [items, categories, settings] = await Promise.all([
          q('SELECT * FROM em_items ORDER BY category,name'),
          q('SELECT * FROM em_categories ORDER BY service,name'),
          loadSettings()
        ]);
        return json({ items: items.rows, categories: categories.rows, settings });
      }

      if (request.method === 'GET' && a === 'me') {
        return json({ user: u || null });
      }

      if (request.method === 'GET' && a === 'staff') {
        needAuth();
        const [orders, items, categories, settings, auditRows, usersRows] = await Promise.all([
          q('SELECT * FROM em_orders ORDER BY created DESC LIMIT 1000'),
          q('SELECT * FROM em_items ORDER BY category,name'),
          q('SELECT * FROM em_categories ORDER BY service,name'),
          loadSettings(),
          hasPerm('audit_view') ? q('SELECT * FROM em_audit ORDER BY created DESC LIMIT 500') : Promise.resolve({ rows: [] }),
          hasPerm('users_manage') ? q('SELECT phone,name,role,active,permissions FROM em_users ORDER BY role,name') : Promise.resolve({ rows: [] })
        ]);
        return json({
          user: u,
          orders: orders.rows,
          items: items.rows,
          categories: categories.rows,
          settings,
          audit: auditRows.rows,
          users: usersRows.rows
        });
      }

      if (request.method !== 'POST') return new Response(null, { status: 405 });
      const origin = request.headers.get('origin');
      if (origin && new URL(origin).host !== url.host) {
        throw Error('Origin tidak valid');
      }

      const b = await request.json().catch(() => ({}));
      const isHttps = url.protocol === 'https:';
      const secFlag = isHttps ? ' Secure;' : '';

      if (a === 'login') {
        const phone = String(b.phone || '');
        if (phone === env.ADMIN_PHONE && env.ADMIN_PASSWORD?.length >= 6) {
          await q(
            "INSERT INTO em_users(phone,name,role,hash,permissions) VALUES($1,'Jimmie','plus',$2,$3) ON CONFLICT DO NOTHING",
            [phone, hash(env.ADMIN_PASSWORD), JSON.stringify(DEFAULT_PERMS.plus)]
          );
        }
        const x = (await q('SELECT * FROM em_users WHERE phone=$1 AND active', [phone])).rows[0];
        if (!x || !equal(hash(String(b.password || ''), x.hash.split(':')[0]), x.hash)) {
          throw Error('Login gagal: Nomor HP atau password salah');
        }

        const activeAgeMs = x.session_at ? (Date.now() - new Date(x.session_at).getTime()) : Infinity;
        if (x.session_id && activeAgeMs < 8 * 3600000 && b.force !== true) {
          return json({
            conflict: true,
            device: x.session_device || 'Perangkat lain',
            loginAt: x.session_at
          }, 409);
        }

        const sid = randomUUID();
        const dev = parseDevice(request.headers.get('user-agent') || '');
        await q('UPDATE em_users SET session_id=$2,session_device=$3,session_at=now() WHERE phone=$1', [phone, sid, dev]);
        if (b.force === true) {
          await q('INSERT INTO em_audit(actor,action,detail) VALUES($1,$2,$3)', [phone, 'kick_session', JSON.stringify({ kickedDevice: x.session_device, newDevice: dev })]);
        }

        const v = Buffer.from(JSON.stringify({ phone, sid, exp: Date.now() + 8 * 3600000 })).toString('base64url');
        return json({ ok: true }, 200, {
          'Set-Cookie': `em_session=${v}.${sign(v, env.SESSION_SECRET)}; HttpOnly;${secFlag} SameSite=Strict; Path=/; Max-Age=28800`
        });
      }

      if (a === 'logout') {
        if (u) {
          await q('UPDATE em_users SET session_id=NULL,session_device=NULL,session_at=NULL WHERE phone=$1', [u.phone]);
        }
        return json({ ok: true }, 200, {
          'Set-Cookie': `em_session=; HttpOnly;${secFlag} SameSite=Strict; Path=/; Max-Age=0`
        });
      }

      if (a === 'order') {
        if (
          !/^(10[1-5]|20[1-9]|21[01]|30[1-9]|31[01])$/.test(String(b.room || '').trim()) ||
          !String(b.guest || '').trim() ||
          !/^\+?\d{8,16}$/.test(String(b.wa || '').trim()) ||
          b.agreed !== true ||
          !Array.isArray(b.items) ||
          !b.items.length ||
          b.items.length > 50
        ) {
          throw Error('Data pesanan tidak valid (kamar 101–105, 201–211, 301–311 dan WA 8–16 digit)');
        }
        let items = [], total = 0;
        for (const i of b.items) {
          if (!Number.isInteger(i.qty) || i.qty < 1 || i.qty > 99 || items.some(x => x.id === i.id)) {
            throw Error('Jumlah tidak valid');
          }
          const m = (await q('SELECT * FROM em_items WHERE id=$1 AND active', [i.id])).rows[0];
          if (!m || m.service !== b.service || (m.stock !== null && m.stock < i.qty)) {
            throw Error('Item tidak tersedia atau stok habis');
          }
          items.push({ id: m.id, name: m.name, price: m.price, qty: i.qty, note: String(i.note || '').slice(0, 300) });
          total += m.price * i.qty;
        }
        const id = randomUUID();
        await q(
          'INSERT INTO em_orders(id,room,guest,wa,service,items,total) VALUES($1,$2,$3,$4,$5,$6,$7)',
          [id, String(b.room).trim(), String(b.guest).trim().slice(0, 100), String(b.wa).trim(), b.service, JSON.stringify(items), total]
        );
        return json({ id, total });
      }

      if (a === 'change_password') {
        needAuth();
        const oldPw = String(b.oldPassword || ''), newPw = String(b.newPassword || '');
        if (newPw.length < 6) throw Error('Password baru minimal 6 karakter');
        const cur = (await q('SELECT hash FROM em_users WHERE phone=$1', [u.phone])).rows[0];
        if (!cur || !equal(hash(oldPw, cur.hash.split(':')[0]), cur.hash)) {
          throw Error('Password lama tidak cocok');
        }
        await q('UPDATE em_users SET hash=$2 WHERE phone=$1', [u.phone, hash(newPw)]);
        await audit('change_password', { phone: u.phone });
        return json({ ok: true });
      }

      if (a === 'action') {
        const o = (await q('SELECT * FROM em_orders WHERE id=$1', [b.id])).rows[0];
        if (!o) throw Error('Pesanan tidak ditemukan');
        if (b.kind === 'confirm' && o.status === 'pending') {
          needPerm('orders_process');
          const resUp = await q("UPDATE em_orders SET status='confirmed',actor=$2,updated=now() WHERE id=$1 AND status='pending' RETURNING id", [o.id, u.phone]);
          if (!resUp.rows.length) throw Error('Pesanan sudah diproses');
        } else if (b.kind === 'cancel' && o.status === 'pending' && String(b.reason || '').trim()) {
          needPerm('orders_process');
          const resUp = await q("UPDATE em_orders SET status='cancelled',reason=$2,actor=$3,updated=now() WHERE id=$1 AND status='pending' RETURNING id", [o.id, String(b.reason).trim(), u.phone]);
          if (!resUp.rows.length) throw Error('Pesanan sudah diproses');
        } else if (b.kind === 'pos' && o.status === 'confirmed' && !o.bill && String(b.bill || '').trim()) {
          needPerm('orders_pos');
          for (const i of o.items) {
            const m = (await q('SELECT * FROM em_items WHERE id=$1', [i.id])).rows[0];
            if (m && m.stock !== null) {
              if (m.stock < i.qty) throw Error('Stok "' + m.name + '" tidak cukup');
              await q('UPDATE em_items SET stock=stock-$2,active=(stock-$2>0) WHERE id=$1', [i.id, i.qty]);
            }
          }
          const resUp = await q('UPDATE em_orders SET bill=$2,actor=$3,updated=now() WHERE id=$1 AND bill IS NULL RETURNING id', [o.id, String(b.bill).trim(), u.phone]);
          if (!resUp.rows.length) throw Error('Nota POS sudah pernah diinput');
        } else {
          throw Error('Status pesanan tidak valid');
        }
        await audit(b.kind, b);
        return json({ ok: true });
      }

      if (a === 'stock') {
        needPerm('stock_crud');
        if (!Number.isInteger(b.stock) || b.stock < 0 || !String(b.reason || '').trim()) {
          throw Error('Stok dan alasan wajib diisi');
        }
        const old = (await q('SELECT * FROM em_items WHERE id=$1', [b.id])).rows[0];
        if (!old) throw Error('Item tidak ditemukan');
        await q('UPDATE em_items SET stock=$2,active=($2>0) WHERE id=$1', [b.id, b.stock]);
        await audit('stock', { id: b.id, name: old.name, stock: b.stock, before: old.stock, reason: String(b.reason).trim() });
        return json({ ok: true });
      }

      if (a === 'item_save') {
        if (!hasPerm('menu_crud') && !hasPerm('stock_crud')) throw Error('Akses ditolak');
        const svc = String(b.service || ''), cat = String(b.category || '').trim(), name = String(b.name || '').trim();
        const price = Number(b.price), stock = (b.stock === '' || b.stock === null || b.stock === undefined) ? null : Number(b.stock);
        const active = b.active !== false && b.active !== 'false';
        const photo = b.photo ? String(b.photo).slice(0, 450000) : null;
        if (!['room', 'drugstore', 'laundry'].includes(svc) || !cat || !name || !Number.isInteger(price) || price <= 0) {
          throw Error('Data menu tidak lengkap atau harga tidak valid');
        }
        if (stock !== null && (!Number.isInteger(stock) || stock < 0)) throw Error('Stok harus angka >= 0');
        await q('INSERT INTO em_categories(service,name) VALUES($1,$2) ON CONFLICT DO NOTHING', [svc, cat]);
        if (b.id) {
          await q('UPDATE em_items SET service=$2,category=$3,name=$4,price=$5,stock=$6,active=$7,photo=COALESCE($8,photo) WHERE id=$1', [b.id, svc, cat, name, price, stock, active, photo]);
          await audit('item_update', { id: b.id, name, price, service: svc, category: cat });
          return json({ ok: true, id: b.id });
        } else {
          const newId = 'item-' + randomUUID().slice(0, 8);
          await q('INSERT INTO em_items(id,service,category,name,price,stock,active,photo) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [newId, svc, cat, name, price, stock, active, photo]);
          await audit('item_create', { id: newId, name, price, service: svc, category: cat });
          return json({ ok: true, id: newId });
        }
      }

      if (a === 'item_delete') {
        if (!hasPerm('menu_crud') && !hasPerm('stock_crud')) throw Error('Akses ditolak');
        if (!b.id) throw Error('ID menu wajib');
        await q('DELETE FROM em_items WHERE id=$1', [b.id]);
        await audit('item_delete', { id: b.id });
        return json({ ok: true });
      }

      if (a === 'category_save') {
        needPerm('category_crud');
        const svc = String(b.service || ''), name = String(b.name || '').trim(), oldName = String(b.oldName || '').trim();
        if (!['room', 'drugstore', 'laundry'].includes(svc) || !name) throw Error('Layanan dan nama kategori wajib');
        if (b.id && oldName) {
          await q('UPDATE em_categories SET name=$2 WHERE id=$1', [b.id, name]);
          await q('UPDATE em_items SET category=$3 WHERE service=$1 AND category=$2', [svc, oldName, name]);
          await audit('category_update', { service: svc, oldName, name });
        } else {
          await q('INSERT INTO em_categories(service,name) VALUES($1,$2) ON CONFLICT DO NOTHING', [svc, name]);
          await audit('category_create', { service: svc, name });
        }
        return json({ ok: true });
      }

      if (a === 'category_delete') {
        needPerm('category_crud');
        if (!b.id) throw Error('ID kategori wajib');
        await q('DELETE FROM em_categories WHERE id=$1', [b.id]);
        await audit('category_delete', { id: b.id });
        return json({ ok: true });
      }

      if (a === 'settings_save') {
        needPerm('store_settings');
        const keys = ['hotel_name', 'hotel_tagline', 'hotel_wa', 'hotel_address', 'hotel_email', 'app_version', 'hotel_logo', 'show_image_services', 'label_room', 'label_drugstore', 'label_laundry'];
        for (const k of keys) {
          if (b[k] !== undefined) {
            await q('INSERT INTO em_settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value', [k, String(b[k]).trim()]);
          }
        }
        await audit('settings_save', { hotel_name: b.hotel_name, app_version: b.app_version });
        return json({ ok: true });
      }

      if (a === 'user') {
        needPerm('users_manage');
        const perms = Array.isArray(b.permissions) ? b.permissions : (DEFAULT_PERMS[b.role] || []);
        if (!/^08\d{7,12}$/.test(b.phone) || !['plus', 'inventory', 'cashier'].includes(b.role) || String(b.password || '').length < 6 || !String(b.name || '').trim()) {
          throw Error('Data akun tidak valid (HP diawali 08, password min. 6 karakter)');
        }
        const n = (await q('SELECT count(*)::int n FROM em_users WHERE role=$1', [b.role])).rows[0].n;
        if (n >= ({ plus: 2, inventory: 3, cashier: 1 })[b.role]) throw Error('Kapasitas role ' + b.role + ' penuh');
        await q('INSERT INTO em_users(phone,name,role,hash,permissions) VALUES($1,$2,$3,$4,$5)', [b.phone, String(b.name).trim(), b.role, hash(b.password), JSON.stringify(perms)]);
        await audit('user', { phone: b.phone, role: b.role, permissions: perms });
        return json({ ok: true });
      }

      if (a === 'user_update') {
        needPerm('users_manage');
        const perms = Array.isArray(b.permissions) ? b.permissions : [];
        if (!b.phone || !String(b.name || '').trim() || !['plus', 'inventory', 'cashier'].includes(b.role)) {
          throw Error('Data update akun tidak valid');
        }
        await q('UPDATE em_users SET name=$2,role=$3,active=$4,permissions=$5 WHERE phone=$1', [b.phone, String(b.name).trim(), b.role, b.active !== false, JSON.stringify(perms)]);
        await audit('user_update', { phone: b.phone, role: b.role, active: b.active !== false, permissions: perms });
        return json({ ok: true });
      }

      if (a === 'user_delete') {
        needPerm('users_manage');
        if (!b.phone || b.phone === u.phone) throw Error('Tidak dapat menghapus akun sendiri');
        await q('DELETE FROM em_users WHERE phone=$1', [b.phone]);
        await audit('user_delete', { phone: b.phone });
        return json({ ok: true });
      }

      throw Error('Aksi tidak tersedia');
    } catch (e) {
      return json({ error: e.code ? 'Operasi database gagal' : e.message }, 400);
    }
  }
};

