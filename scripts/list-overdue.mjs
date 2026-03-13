/**
 * Lista tickets vencidos (due_by < hoy y aún abiertos/pendientes).
 * Uso: node scripts/list-overdue.mjs
 * Env: FRESHDESK_DOMAIN, FRESHDESK_API_KEY
 */
const domain = process.env.FRESHDESK_DOMAIN || "numia";
const apiKey = process.env.FRESHDESK_API_KEY;
if (!apiKey) {
  console.error("Falta FRESHDESK_API_KEY");
  process.exit(1);
}
const auth = Buffer.from(`${apiKey}:X`).toString("base64");
const base = `https://${domain}.freshdesk.com/api/v2`;

async function getTickets(page = 1) {
  const res = await fetch(`${base}/tickets?per_page=100&page=${page}`, {
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
  return res.json();
}

const now = new Date();
const all = [];
let page = 1;
let batch;
do {
  batch = await getTickets(page);
  all.push(...(batch || []));
  page++;
} while (Array.isArray(batch) && batch.length === 100);

const tagFilter = process.argv[2]; // ej: "N3-desarrollo" o "N3 Desarrollo"

const vencidos = all.filter((t) => {
  const due = t.due_by ? new Date(t.due_by) : null;
  const openOrPending = [2, 3].includes(t.status); // 2=Open, 3=Pending
  if (!due || due >= now || !openOrPending) return false;
  if (!tagFilter) return true;
  const tags = (t.tags || []).map((x) => String(x).toLowerCase());
  const matchTag = tagFilter.toLowerCase().replace(/-/g, " ");
  return tags.some((tag) => tag.includes(matchTag) || matchTag.includes(tag.replace(/\s/g, "-")));
});

console.log(JSON.stringify(vencidos, null, 2));
