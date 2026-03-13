# MCP Freshdesk

Servidor MCP (Model Context Protocol) que expone la API de Freshdesk para usar desde Cursor u otros clientes MCP.

## Requisitos

- Node.js 18+
- Cuenta Freshdesk con API key (no disponible en plan Sprout)

## Configuración

1. **API key de Freshdesk**  
   En Freshdesk: perfil (icono arriba a la derecha) → **Profile Settings** → copiar **API Key**.

2. **Variables de entorno** (para ejecutar el servidor):
   - `FRESHDESK_DOMAIN`: subdominio de tu helpdesk (ej. `miempresa` → `miempresa.freshdesk.com`)
   - `FRESHDESK_API_KEY`: la API key copiada

## Instalación

```bash
cd mcp-freshdesk
npm install
npm run build
```

## Uso en Cursor

Este proyecto ya incluye la configuración en **`.cursor/mcp.json`** (crea una copia desde `.cursor/mcp.json.example` y rellena tu dominio y API key si no existe).

1. **Compila el servidor** (una vez):
   ```bash
   cd mcp-freshdesk && npm install && npm run build
   ```
2. **Reinicia Cursor** por completo para que cargue el MCP.
3. En el chat de Cursor deberías poder usar las herramientas de Freshdesk (listar tickets, crear ticket, etc.).

Si configuras a mano: **Cursor Settings** → **MCP** → command `node`, args `["mcp-freshdesk/dist/index.js"]`, y las env `FRESHDESK_DOMAIN` y `FRESHDESK_API_KEY`.

## Herramientas disponibles

| Tool | Descripción |
|------|-------------|
| `freshdesk_list_tickets` | Lista tickets (paginación, filtros status/priority) |
| `freshdesk_get_ticket` | Obtiene un ticket por ID |
| `freshdesk_create_ticket` | Crea un ticket |
| `freshdesk_update_ticket` | Actualiza un ticket |
| `freshdesk_reply_ticket` | Responde a un ticket (público) |
| `freshdesk_add_note` | Añade nota (pública o privada) |
| `freshdesk_search_tickets` | Busca tickets por texto |
| `freshdesk_list_contacts` | Lista contactos |
| `freshdesk_get_contact` | Obtiene un contacto |
| `freshdesk_create_contact` | Crea un contacto |
| `freshdesk_list_agents` | Lista agentes |
| `freshdesk_get_agent` | Obtiene un agente |
| `freshdesk_list_companies` | Lista empresas |
| `freshdesk_get_company` | Obtiene una empresa |

API de referencia: [developer.freshdesk.com/api](https://developer.freshdesk.com/api/)
