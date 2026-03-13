#!/usr/bin/env node

/**
 * MCP Server para Freshdesk.
 * Expone herramientas para tickets, contactos, agentes y empresas.
 *
 * Variables de entorno:
 *   FRESHDESK_DOMAIN - dominio (ej: mycompany para mycompany.freshdesk.com)
 *   FRESHDESK_API_KEY - API key del agente (Profile Settings en Freshdesk)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { FreshdeskClient } from "./freshdesk-client.js";

const DOMAIN = process.env.FRESHDESK_DOMAIN;
const API_KEY = process.env.FRESHDESK_API_KEY;

function getClient(): FreshdeskClient {
  if (!DOMAIN || !API_KEY) {
    throw new Error(
      "Configura FRESHDESK_DOMAIN y FRESHDESK_API_KEY. La API key está en Freshdesk > Profile Settings."
    );
  }
  return new FreshdeskClient({ domain: DOMAIN, apiKey: API_KEY });
}

function jsonText(obj: unknown): string {
  return JSON.stringify(obj, null, 2);
}

const server = new McpServer(
  { name: "freshdesk", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// --- Tickets
server.registerTool(
  "freshdesk_list_tickets",
  {
    description: "Lista tickets de Freshdesk con paginación y filtros opcionales (status, priority).",
    inputSchema: {
      page: z.number().int().min(1).optional().describe("Página (por defecto 1)"),
      per_page: z.number().int().min(1).max(100).optional().describe("Resultados por página (máx 100)"),
      status: z.number().int().optional().describe("2=Open, 3=Pending, 4=Resolved, 5=Closed"),
      priority: z.number().int().optional().describe("1=Low, 2=Medium, 3=High, 4=Urgent"),
    },
  },
  async (args) => {
    const result = await getClient().listTickets(args);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_get_ticket",
  {
    description: "Obtiene un ticket por ID. Opcionalmente incluye requester con include=requester.",
    inputSchema: {
      id: z.number().int().describe("ID del ticket"),
      include: z.string().optional().describe("Incluir recurso extra, ej: requester"),
    },
  },
  async (args) => {
    const result = await getClient().getTicket(args.id, args.include);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_create_ticket",
  {
    description: "Crea un ticket. Requiere subject y description o email (para crear requester).",
    inputSchema: {
      subject: z.string().describe("Asunto del ticket"),
      description: z.string().optional(),
      email: z.string().email().optional().describe("Email del solicitante"),
      requester_id: z.number().int().optional(),
      priority: z.number().int().optional().describe("1=Low, 2=Medium, 3=High, 4=Urgent"),
      status: z.number().int().optional().describe("2=Open, 3=Pending, 4=Resolved, 5=Closed"),
    },
  },
  async (args) => {
    const result = await getClient().createTicket({
      subject: args.subject,
      description: args.description,
      email: args.email,
      requester_id: args.requester_id,
      priority: args.priority,
      status: args.status,
    });
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_update_ticket",
  {
    description: "Actualiza un ticket (status, priority, assignee, etc.).",
    inputSchema: {
      id: z.number().int().describe("ID del ticket"),
      status: z.number().int().optional(),
      priority: z.number().int().optional(),
      assignee_id: z.number().int().optional(),
      description: z.string().optional(),
    },
  },
  async (args) => {
    const { id, ...body } = args;
    const result = await getClient().updateTicket(id, body);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_reply_ticket",
  {
    description: "Responde a un ticket (respuesta pública).",
    inputSchema: {
      id: z.number().int().describe("ID del ticket"),
      body: z.string().describe("Contenido de la respuesta"),
    },
  },
  async (args) => {
    const result = await getClient().replyTicket(args.id, args.body);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_add_note",
  {
    description: "Añade una nota (privada o pública) a un ticket.",
    inputSchema: {
      ticket_id: z.number().int().describe("ID del ticket"),
      body: z.string().describe("Contenido de la nota"),
      private: z.boolean().optional().default(true).describe("Nota privada (solo agentes)"),
    },
  },
  async (args) => {
    const result = await getClient().createNote(args.ticket_id, args.body, args.private ?? true);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_search_tickets",
  {
    description: "Busca tickets por texto (query).",
    inputSchema: { query: z.string().describe("Texto a buscar") },
  },
  async (args) => {
    const result = await getClient().searchTickets(args.query);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

// --- Contacts
server.registerTool(
  "freshdesk_list_contacts",
  {
    description: "Lista contactos con paginación.",
    inputSchema: {
      page: z.number().int().min(1).optional(),
      per_page: z.number().int().min(1).max(100).optional(),
    },
  },
  async (args) => {
    const result = await getClient().listContacts(args);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_get_contact",
  {
    description: "Obtiene un contacto por ID.",
    inputSchema: { id: z.number().int().describe("ID del contacto") },
  },
  async (args) => {
    const result = await getClient().getContact(args.id);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_create_contact",
  {
    description: "Crea un contacto (nombre y email obligatorios).",
    inputSchema: {
      name: z.string().describe("Nombre"),
      email: z.string().email().describe("Email"),
      phone: z.string().optional(),
    },
  },
  async (args) => {
    const result = await getClient().createContact({
      name: args.name,
      email: args.email,
      phone: args.phone,
    });
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

// --- Agents
server.registerTool(
  "freshdesk_list_agents",
  {
    description: "Lista agentes del helpdesk.",
    inputSchema: {
      page: z.number().int().min(1).optional(),
      per_page: z.number().int().min(1).max(100).optional(),
    },
  },
  async (args) => {
    const result = await getClient().listAgents(args);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_get_agent",
  {
    description: "Obtiene un agente por ID.",
    inputSchema: { id: z.number().int().describe("ID del agente") },
  },
  async (args) => {
    const result = await getClient().getAgent(args.id);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

// --- Groups
server.registerTool(
  "freshdesk_list_groups",
  {
    description: "Lista grupos del helpdesk (para obtener group_id por nombre, ej. N3-Desarrollo).",
    inputSchema: {
      page: z.number().int().min(1).optional(),
      per_page: z.number().int().min(1).max(100).optional(),
    },
  },
  async (args) => {
    const result = await getClient().listGroups(args);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_get_group",
  {
    description: "Obtiene un grupo por ID.",
    inputSchema: { id: z.number().int().describe("ID del grupo") },
  },
  async (args) => {
    const result = await getClient().getGroup(args.id);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

// --- Companies
server.registerTool(
  "freshdesk_list_companies",
  {
    description: "Lista empresas con paginación.",
    inputSchema: {
      page: z.number().int().min(1).optional(),
      per_page: z.number().int().min(1).max(100).optional(),
    },
  },
  async (args) => {
    const result = await getClient().listCompanies(args);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

server.registerTool(
  "freshdesk_get_company",
  {
    description: "Obtiene una empresa por ID.",
    inputSchema: { id: z.number().int().describe("ID de la empresa") },
  },
  async (args) => {
    const result = await getClient().getCompany(args.id);
    return { content: [{ type: "text", text: jsonText(result) }] };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("MCP Freshdesk server running on stdio");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
