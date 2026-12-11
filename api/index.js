import pg from 'pg';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual, createHmac } from 'node:crypto';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
const hash = (p, s = randomBytes(16).toString('hex')) => s + ':' + scryptSync(p, s, 64).toString('hex');
const sign = x => createHmac('sha256', process.env.SESSION_SECRET).update(x).digest('hex');
const equal = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  let c;
  try {
    if (!process.env.DATABASE_URL || !(process.env.SESSION_SECRET?.length >= 32)) {
      throw Error('Konfigurasi server belum lengkap');
    }
    c = await pool.connect();
    const q = (s, p = []) => c.query(s, p);
    const b = req.body || {}, a = req.query.action;
    let u = null;
    const t = (req.headers.cookie || '').match(/(?:^|; )em_session=([^;]+)/)?.[1];
    if (t) {
      const [v, s] = t.split('.');
      if (equal(sign(v), s)) {
        const d = JSON.parse(Buffer.from(v, 'base64url'));
        if (d.exp > Date.now()) {
          u = (await q('SELECT phone,name,role FROM em_users WHERE phone=$1 AND active', [d.phone])).rows[0];
        }
      }
    }
    const need = (roles) => {
      if (!u || !roles.includes(u.role)) throw Error('Akses ditolak');
    };
    const audit = (action, detail) => q('INSERT INTO em_audit(actor,action,detail) VALUES($1,$2,$3)', [u.phone, action, JSON.stringify(detail)]);

    if (req.method === 'GET' && a === 'catalog') {
      return res.json((await q('SELECT * FROM em_items ORDER BY category,name')).rows);
    }

    if (req.method === 'GET' && a === 'staff') {
      need(['plus', 'inventory', 'cashier']);
      return res.json({
        user: u,
        orders: (await q('SELECT * FROM em_orders ORDER BY created DESC LIMIT 1000')).rows,
        items: (await q('SELECT * FROM em_items ORDER BY category,name')).rows,
        audit: u.role === 'plus' ? (await q('SELECT * FROM em_audit ORDER BY created DESC LIMIT 500')).rows : [],
        users: u.role === 'plus' ? (await q('SELECT phone,name,role,active FROM em_users ORDER BY role,name')).rows : []
      });
    }

    if (req.method !== 'POST') return res.status(405).end();
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) {
      throw Error('Origin tidak valid');
    }

    const isHttps = req.headers['x-forwarded-proto'] === 'https' || Boolean(req.socket?.encrypted);
    const secFlag = isHttps ? ' Secure;' : '';

    if (a === 'login') {
      const phone = String(b.phone || '');
      if (phone === process.env.ADMIN_PHONE && process.env.ADMIN_PASSWORD?.length >= 12) {
        await q("INSERT INTO em_users(phone,name,role,hash) VALUES($1,'Jimmie','plus',$2) ON CONFLICT DO NOTHING", [phone, hash(process.env.ADMIN_PASSWORD)]);
      }
      const x = (await q('SELECT * FROM em_users WHERE phone=$1 AND active', [phone])).rows[0];
      if (!x || !equal(hash(String(b.password || ''), x.hash.split(':')[0]), x.hash)) {
        throw Error('Login gagal');
      }
      const v = Buffer.from(JSON.stringify({ phone, exp: Date.now() + 8 * 3600000 })).toString('base64url');
      res.setHeader('Set-Cookie', `em_session=${v}.${sign(v)}; HttpOnly;${secFlag} SameSite=Strict; Path=/; Max-Age=28800`);
      return res.json({ ok: true });
    }

    if (a === 'logout') {
      res.setHeader('Set-Cookie', `em_session=; HttpOnly;${secFlag} SameSite=Strict; Path=/; Max-Age=0`);
      return res.json({ ok: true });
    }

    await q('BEGIN');

    if (a === 'order') {
      if (
        !/^(10[1-5]|20[1-9]|21[01]|30[1-9]|31[01])$/.test(b.room) ||
        !String(b.guest || '').trim() ||
        !/^\+?\d{8,16}$/.test(b.wa) ||
        b.agreed !== true ||
        !Array.isArray(b.items) ||
        !b.items.length ||
        b.items.length > 50
      ) {
        throw Error('Data pesanan tidak valid');
      }
      let items = [], total = 0;
      for (const i of b.items) {
        if (!Number.isInteger(i.qty) || i.qty < 1 || i.qty > 99 || items.some(x => x.id === i.id)) {
          throw Error('Jumlah tidak valid');
        }
        const m = (await q('SELECT * FROM em_items WHERE id=$1 AND active', [i.id])).rows[0];
        if (!m || m.service !== b.service || (m.stock !== null && m.stock < i.qty)) {
          throw Error('Item tidak tersedia');
        }
        items.push({ id: m.id, name: m.name, price: m.price, qty: i.qty, note: String(i.note || '').slice(0, 300) });
        total += m.price * i.qty;
      }
      const id = randomUUID();
      await q('INSERT INTO em_orders(id,room,guest,wa,service,items,total) VALUES($1,$2,$3,$4,$5,$6,$7)', [id, b.room, String(b.guest).slice(0, 100), b.wa, b.service, JSON.stringify(items), total]);
      await q('COMMIT');
      return res.json({ id, total });
    }

    if (a === 'action') {
      need(['cashier']);
      const o = (await q('SELECT * FROM em_orders WHERE id=$1 FOR UPDATE', [b.id])).rows[0];
      if (!o) throw Error('Pesanan tidak ditemukan');
      if (b.kind === 'confirm' && o.status === 'pending') {
        await q("UPDATE em_orders SET status='confirmed',actor=$2,updated=now() WHERE id=$1", [o.id, u.phone]);
      } else if (b.kind === 'cancel' && o.status === 'pending' && String(b.reason || '').trim()) {
        await q("UPDATE em_orders SET status='cancelled',reason=$2,actor=$3,updated=now() WHERE id=$1", [o.id, b.reason, u.phone]);
      } else if (b.kind === 'pos' && o.status === 'confirmed' && !o.bill && String(b.bill || '').trim()) {
        for (const i of o.items) {
          const m = (await q('SELECT * FROM em_items WHERE id=$1 FOR UPDATE', [i.id])).rows[0];
          if (!m) throw Error('Item tidak ditemukan');
          if (m.stock !== null) {
            if (m.stock < i.qty) throw Error('Stok tidak cukup');
            await q('UPDATE em_items SET stock=stock-$2,active=(stock-$2>0) WHERE id=$1', [i.id, i.qty]);
          }
        }
        await q('UPDATE em_orders SET bill=$2,actor=$3,updated=now() WHERE id=$1', [o.id, b.bill.trim(), u.phone]);
      } else {
        throw Error('Status tidak valid');
      }
      await audit(b.kind, b);
    } else if (a === 'stock') {
      need(['plus', 'inventory']);
      if (!Number.isInteger(b.stock) || b.stock < 0 || !String(b.reason || '').trim()) {
        throw Error('Stok dan alasan wajib');
      }
      const old = (await q('SELECT * FROM em_items WHERE id=$1 FOR UPDATE', [b.id])).rows[0];
      if (!old || !['Minuman', 'Drugstore'].includes(old.category)) {
        throw Error('Item tidak dilacak');
      }
      await q('UPDATE em_items SET stock=$2,active=($2>0) WHERE id=$1', [b.id, b.stock]);
      await audit('stock', { ...b, before: old.stock });
    } else if (a === 'user') {
      need(['plus']);
      if (!/^08\d{7,12}$/.test(b.phone) || !['plus', 'inventory', 'cashier'].includes(b.role) || String(b.password || '').length < 12 || !String(b.name || '').trim()) {
        throw Error('Data akun tidak valid');
      }
      await q('LOCK TABLE em_users IN SHARE ROW EXCLUSIVE MODE');
      const n = (await q('SELECT count(*)::int n FROM em_users WHERE role=$1', [b.role])).rows[0].n;
      if (n >= ({ plus: 2, inventory: 3, cashier: 1 })[b.role]) {
        throw Error('Kapasitas penuh');
      }
      await q('INSERT INTO em_users(phone,name,role,hash) VALUES($1,$2,$3,$4)', [b.phone, b.name, b.role, hash(b.password)]);
      await audit('user', { phone: b.phone, role: b.role });
    } else {
      throw Error('Aksi tidak tersedia');
    }

    await q('COMMIT');
    return res.json({ ok: true });
  } catch (e) {
    if (c) await c.query('ROLLBACK').catch(() => {});
    return res.status(400).json({ error: e.code ? 'Operasi database gagal' : e.message });
  } finally {
    c?.release();
  }
}
