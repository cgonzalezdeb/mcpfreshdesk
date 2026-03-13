/**
 * Cliente HTTP para la API v2 de Freshdesk.
 * Auth: Basic con api_key:X
 * Docs: https://developer.freshdesk.com/api/
 */

const BASE_PATH = "/api/v2";

export type FreshdeskConfig = {
  domain: string;  // e.g. "mycompany" -> mycompany.freshdesk.com
  apiKey: string;
};

function getBaseUrl(domain: string): string {
  const d = domain.replace(/^https?:\/\//, "").replace(/\.freshdesk\.com.*/, "");
  return `https://${d}.freshdesk.com`;
}

export class FreshdeskClient {
  private baseUrl: string;
  private authHeader: string;

  constructor(config: FreshdeskConfig) {
    this.baseUrl = getBaseUrl(config.domain);
    const encoded = Buffer.from(`${config.apiKey}:X`).toString("base64");
    this.authHeader = `Basic ${encoded}`;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: object,
    params?: Record<string, string | number>
  ): Promise<T> {
    const url = new URL(BASE_PATH + path, this.baseUrl);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
    }
    const headers: Record<string, string> = {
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
      let errBody: { description?: string; errors?: Array<{ field?: string; message?: string }> } = {};
      try {
        errBody = JSON.parse(text);
      } catch {
        errBody = { description: text };
      }
      const msg = errBody.description || errBody.errors?.[0]?.message || text || res.statusText;
      throw new Error(`Freshdesk API ${res.status}: ${msg}`);
    }
    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
  }

  async get<T>(path: string, params?: Record<string, string | number>): Promise<T> {
    return this.request<T>("GET", path, undefined, params);
  }

  async post<T>(path: string, body: object): Promise<T> {
    return this.request<T>("POST", path, body);
  }

  async put<T>(path: string, body: object): Promise<T> {
    return this.request<T>("PUT", path, body);
  }

  async delete(path: string): Promise<void> {
    return this.request<void>("DELETE", path);
  }

  // --- Tickets
  listTickets(params?: { page?: number; per_page?: number; status?: number; priority?: number; order_by?: string; order_type?: string }) {
    return this.get<object[]>("/tickets", params as Record<string, string | number>);
  }

  getTicket(id: number, include?: string) {
    const path = include ? `/tickets/${id}?include=${encodeURIComponent(include)}` : `/tickets/${id}`;
    return this.get<object>(path);
  }

  createTicket(body: {
    subject: string;
    description?: string;
    email?: string;
    requester_id?: number;
    priority?: number;
    status?: number;
    [key: string]: unknown;
  }) {
    return this.post<object>("/tickets", body);
  }

  updateTicket(id: number, body: object) {
    return this.put<object>(`/tickets/${id}`, body);
  }

  replyTicket(id: number, body: string, privateNote = false) {
    return this.post<object>(`/tickets/${id}/reply`, { body, private: privateNote });
  }

  createNote(ticketId: number, body: string, privateNote = false) {
    return this.post<object>(`/tickets/${ticketId}/notes`, { body, private: privateNote });
  }

  searchTickets(query: string) {
    return this.get<{ results: object[] }>(`/search/tickets`, { query: `"${query.replace(/"/g, '\\"')}"` });
  }

  // --- Contacts
  listContacts(params?: { page?: number; per_page?: number }) {
    return this.get<object[]>("/contacts", params as Record<string, string | number>);
  }

  getContact(id: number) {
    return this.get<object>(`/contacts/${id}`);
  }

  createContact(body: { name: string; email: string; [key: string]: unknown }) {
    return this.post<object>("/contacts", body);
  }

  updateContact(id: number, body: object) {
    return this.put<object>(`/contacts/${id}`, body);
  }

  // --- Agents
  listAgents(params?: { page?: number; per_page?: number }) {
    return this.get<object[]>("/agents", params as Record<string, string | number>);
  }

  getAgent(id: number) {
    return this.get<object>(`/agents/${id}`);
  }

  // --- Companies
  listCompanies(params?: { page?: number; per_page?: number }) {
    return this.get<object[]>("/companies", params as Record<string, string | number>);
  }

  getCompany(id: number) {
    return this.get<object>(`/companies/${id}`);
  }

  // --- Groups
  listGroups(params?: { page?: number; per_page?: number }) {
    return this.get<object[]>("/groups", params as Record<string, string | number>);
  }

  getGroup(id: number) {
    return this.get<object>(`/groups/${id}`);
  }
}
