/**
 * Lista tickets asignados a un agente por nombre (ej. "Matias Añaños").
 * Busca por responder_id e internal_agent_id.
 * Uso: node scripts/list-tickets-by-agent.mjs "Matias Añaños"
 * Env: FRESHDESK_DOMAIN, FRESHDESK_API_KEY
 */
const domain = process.env.FRESHDESK_DOMAIN || "numia";
const apiKey = process.env.FRESHDESK_API_KEY;
const agentName = process.argv[2];
if (!apiKey) {
  console.error("Falta FRESHDESK_API_KEY");
  process.exit(1);
}
if (!agentName) {
  console.error('Uso: node scripts/list-tickets-by-agent.mjs "Nombre del agente"');
  process.exit(1);
}
const auth = Buffer.from(`${apiKey}:X`).toString("base64");
const base = `https://${domain}.freshdesk.com/api/v2`;

function normalize(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\u0300/g, "")
    .trim();
}
const searchName = normalize(agentName);

async function getAgentsAutocomplete(term) {
  const res = await fetch(`${base}/agents/autocomplete?term=${encodeURIComponent(term)}`, {
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`API agents autocomplete ${res.status}: ${await res.text()}`);
  return res.json();
}

async function getTickets(page = 1) {
  const res = await fetch(`${base}/tickets?per_page=100&page=${page}`, {
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`API tickets ${res.status}: ${await res.text()}`);
  return res.json();
}

// Buscar agente por nombre: primero autocomplete (menos permisos), luego coincidencia
let agentId = null;
const terms = [agentName, "Matias", "Añaños", "Ananos"];
for (const term of terms) {
  const list = await getAgentsAutocomplete(term);
  const arr = Array.isArray(list) ? list : [];
  for (const a of arr) {
    const name = (a.contact && a.contact.name) || (a.user && a.user.name) || a.name || "";
    if (normalize(name).includes(searchName) || searchName.includes(normalize(name))) {
      agentId = a.id;
      break;
    }
  }
  if (agentId != null) break;
}
if (agentId == null) {
  console.error(`No se encontró ningún agente con nombre similar a "${agentName}". (Autocomplete puede requerir permisos.)`);
  process.exit(1);
}

// Traer todos los tickets y filtrar por responder_id o internal_agent_id
const allTickets = [];
let ticketPage = 1;
let batch;
do {
  batch = await getTickets(ticketPage);
  allTickets.push(...(batch || []));
  ticketPage++;
} while (Array.isArray(batch) && batch.length === 100);

const tickets = allTickets.filter(
  (t) => t.responder_id === agentId || t.internal_agent_id === agentId
);

console.log(JSON.stringify(tickets, null, 2));
