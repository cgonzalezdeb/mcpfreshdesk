/**
 * Cliente HTTP para la API v2 de Freshdesk.
 * Auth: Basic con api_key:X
 * Docs: https://developer.freshdesk.com/api/
 */
const BASE_PATH = "/api/v2";
function getBaseUrl(domain) {
    const d = domain.replace(/^https?:\/\//, "").replace(/\.freshdesk\.com.*/, "");
    return `https://${d}.freshdesk.com`;
}
export class FreshdeskClient {
    baseUrl;
    authHeader;
    constructor(config) {
        this.baseUrl = getBaseUrl(config.domain);
        const encoded = Buffer.from(`${config.apiKey}:X`).toString("base64");
        this.authHeader = `Basic ${encoded}`;
    }
    async request(method, path, body, params) {
        const url = new URL(BASE_PATH + path, this.baseUrl);
        if (params) {
            Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
        }
        const headers = {
            Authorization: this.authHeader,
            "Content-Type": "application/json",
        };
        const res = await fetch(url.toString(), {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
        });
        if (!res.ok) {
            const text = await res.text();
            let errBody = {};
            try {
                errBody = JSON.parse(text);
            }
            catch {
                errBody = { description: text };
            }
            const msg = errBody.description || errBody.errors?.[0]?.message || text || res.statusText;
            throw new Error(`Freshdesk API ${res.status}: ${msg}`);
        }
        if (res.status === 204)
            return undefined;
        return res.json();
    }
    async get(path, params) {
        return this.request("GET", path, undefined, params);
    }
    async post(path, body) {
        return this.request("POST", path, body);
    }
    async put(path, body) {
        return this.request("PUT", path, body);
    }
    async delete(path) {
        return this.request("DELETE", path);
    }
    // --- Tickets
    listTickets(params) {
        return this.get("/tickets", params);
    }
    getTicket(id, include) {
        const path = include ? `/tickets/${id}?include=${encodeURIComponent(include)}` : `/tickets/${id}`;
        return this.get(path);
    }
    createTicket(body) {
        return this.post("/tickets", body);
    }
    updateTicket(id, body) {
        return this.put(`/tickets/${id}`, body);
    }
    replyTicket(id, body, privateNote = false) {
        return this.post(`/tickets/${id}/reply`, { body, private: privateNote });
    }
    createNote(ticketId, body, privateNote = false) {
        return this.post(`/tickets/${ticketId}/notes`, { body, private: privateNote });
    }
    searchTickets(query) {
        return this.get(`/search/tickets`, { query: `"${query.replace(/"/g, '\\"')}"` });
    }
    // --- Contacts
    listContacts(params) {
        return this.get("/contacts", params);
    }
    getContact(id) {
        return this.get(`/contacts/${id}`);
    }
    createContact(body) {
        return this.post("/contacts", body);
    }
    updateContact(id, body) {
        return this.put(`/contacts/${id}`, body);
    }
    // --- Agents
    listAgents(params) {
        return this.get("/agents", params);
    }
    getAgent(id) {
        return this.get(`/agents/${id}`);
    }
    // --- Companies
    listCompanies(params) {
        return this.get("/companies", params);
    }
    getCompany(id) {
        return this.get(`/companies/${id}`);
    }
    // --- Groups
    listGroups(params) {
        return this.get("/groups", params);
    }
    getGroup(id) {
        return this.get(`/groups/${id}`);
    }
}
