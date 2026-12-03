import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL belum diatur. Jalankan npm run setup dulu.");
  process.exit(1);
}

const CHANNELS = [
  { name: "Tokopedia", type: "marketplace" },
  { name: "Shopee", type: "marketplace" },
  { name: "Toko Offline", type: "offline" },
];

const PRODUCTS = {
  Tokopedia: [
    ["Kaos Oversize Basic Hitam", 139000],
    ["Tumbler Stainless 500ml", 159000],
    ["Topi Baseball Navy", 79000],
    ["Sandal Slide Unisex", 129000],
    ["Totebag Kanvas Hitam", 95000],
    ["Celana Chino Krem", 219000],
    ["Kemeja Linen Sage", 289000],
  ],
  Shopee: [
    ["Kaos Oversize Basic Putih", 139000],
    ["Totebag Kanvas Natural", 89000],
    ["Hoodie Fleece Cream", 249000],
    ["Jaket Bomber Olive", 349000],
    ["Celana Chino Krem", 219000],
    ["Topi Baseball Navy", 79000],
    ["Tumbler Stainless 500ml", 159000],
  ],
  "Toko Offline": [
    ["Kaos Oversize Basic Hitam", 139000],
    ["Hoodie Fleece Cream", 249000],
    ["Kemeja Linen Sage", 289000],
    ["Jaket Bomber Olive", 349000],
    ["Sandal Slide Unisex", 129000],
    ["Totebag Kanvas Natural", 89000],
  ],
};

const NOTES = ["", "", "", "Repeat order", "Ada diskon 10%", "Beli langsung di toko", "Ukuran L", "Minta gift wrap", ""];

function mulberry32(seed) {
  let value = seed;
  return function random() {
    value |= 0;
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoDay(offsetDays) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays));
}

const client = new Client({ connectionString });
await client.connect();

try {
  const { rows: users } = await client.query('select id, name from "user" order by created_at asc limit 1');
  if (!users.length) {
    console.error("Belum ada akun. Daftar dulu di /sign-up, lalu jalankan seed ini.");
    process.exit(1);
  }
  const user = users[0];

  const channelIds = new Map();
  for (const channel of CHANNELS) {
    const { rows } = await client.query(
      `insert into channels (name, type) values ($1, $2)
       on conflict (name) do update set type = excluded.type, is_active = true
       returning id, name`,
      [channel.name, channel.type],
    );
    channelIds.set(rows[0].name, rows[0].id);
  }

  const { rows: existing } = await client.query("select count(*)::int as count from sales where user_id = $1", [user.id]);
  if (existing[0].count > 0) {
    console.log(`Seed dilewati: ${existing[0].count} transaksi sudah ada untuk ${user.name}.`);
    process.exit(0);
  }

  const random = mulberry32(20261203);
  let inserted = 0;

  for (let offset = -59; offset <= 0; offset += 1) {
    const date = isoDay(offset);
    const weekday = date.getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    const count = (weekend ? 4 : 3) + Math.floor(random() * 3) + (offset === 0 ? 2 : 0);

    for (let i = 0; i < count; i += 1) {
      const roll = random();
      const channelName = roll < 0.46 ? "Tokopedia" : roll < 0.8 ? "Shopee" : "Toko Offline";
      const catalog = PRODUCTS[channelName];
      const [productName, unitPrice] = catalog[Math.floor(random() * catalog.length)];
      const quantity = 1 + Math.floor(random() * 3);
      const note = NOTES[Math.floor(random() * NOTES.length)];

      await client.query(
        `insert into sales (user_id, channel_id, sale_date, product_name, quantity, unit_price, total_amount, note)
         values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          user.id,
          channelIds.get(channelName),
          date.toISOString().slice(0, 10),
          productName,
          quantity,
          unitPrice,
          quantity * unitPrice,
          note || null,
        ],
      );
      inserted += 1;
    }
  }

  console.log(`Seed selesai: ${inserted} transaksi untuk ${user.name}.`);
} finally {
  await client.end();
}
