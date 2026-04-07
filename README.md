# MCP CRUD SSE Server

Session-based MCP server over HTTP (`/mcp`) with Server-Sent Events (SSE), exposing task CRUD tools backed by a JSON file store.

## What this project does

- Runs an MCP server over HTTP.
- Supports session-based MCP requests (`initialize` first, then reuse `Mcp-Session-Id`).
- Exposes these tools:
  - `create_task`
  - `get_tasks`
  - `update_task`
  - `delete_task` (requires `confirm: true`)
- Persists tasks to `src/data/tasks.json`.

## Tech stack

- Node.js + TypeScript
- `@modelcontextprotocol/sdk`
- Zod for tool schemas

## Quick start (local)

### 1) Install dependencies

```bash
npm install
```

### 2) Run the server

```bash
npm run dev
```

Default URL:

```text
http://localhost:3000
```

### 3) Health check

```bash
curl http://localhost:3000/health
```

Expected response:

```json
{ "status": "ok" }
```

## How to test locally (MCP over HTTP)

Use the same flow for local and Render. Only `BASE_URL` changes.

### 1) Set local base URL

```bash
BASE_URL="http://localhost:3000"
```

### 2) Initialize MCP session

```bash
curl -i -N -X POST "$BASE_URL/mcp" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2025-03-26",
      "capabilities": {},
      "clientInfo": {
        "name": "curl-local",
        "version": "1.0.0"
      }
    }
  }'
```

Copy `Mcp-Session-Id` from response headers:

```bash
SESSION_ID="<PASTE_SESSION_ID>"
```

### 3) List tools

```bash
curl -i -N -X POST "$BASE_URL/mcp" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "Mcp-Session-Id: $SESSION_ID" \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/list"
  }'
```

### 4) Create a task

```bash
curl -i -N -X POST "$BASE_URL/mcp" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "Mcp-Session-Id: $SESSION_ID" \
  -d '{
    "jsonrpc": "2.0",
    "id": 3,
    "method": "tools/call",
    "params": {
      "name": "create_task",
      "arguments": {
        "title": "Readme test task",
        "description": "created during local testing"
      }
    }
  }'
```

Copy the returned task `id`:

```bash
TASK_ID="<PASTE_TASK_ID>"
```

### 5) Get all tasks

```bash
curl -i -N -X POST "$BASE_URL/mcp" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "Mcp-Session-Id: $SESSION_ID" \
  -d '{
    "jsonrpc": "2.0",
    "id": 4,
    "method": "tools/call",
    "params": {
      "name": "get_tasks",
      "arguments": {}
    }
  }'
```

### 6) Update a task

```bash
curl -i -N -X POST "$BASE_URL/mcp" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "Mcp-Session-Id: $SESSION_ID" \
  -d "{
    \"jsonrpc\": \"2.0\",
    \"id\": 5,
    \"method\": \"tools/call\",
    \"params\": {
      \"name\": \"update_task\",
      \"arguments\": {
        \"id\": \"$TASK_ID\",
        \"status\": \"completed\"
      }
    }
  }"
```

### 7) Delete a task

```bash
curl -i -N -X POST "$BASE_URL/mcp" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "Mcp-Session-Id: $SESSION_ID" \
  -d "{
    \"jsonrpc\": \"2.0\",
    \"id\": 6,
    \"method\": \"tools/call\",
    \"params\": {
      \"name\": \"delete_task\",
      \"arguments\": {
        \"id\": \"$TASK_ID\",
        \"confirm\": true
      }
    }
  }"
```

## How to test from Render

After deploying to Render, run the same MCP tests against your Render URL.

### 1) Render service settings

- Runtime: Node
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment variables:
  - `PORT` is provided by Render automatically.

### 2) Set Render base URL

```bash
BASE_URL="https://<your-render-service>.onrender.com"
```

### 3) Verify service is live

```bash
curl "$BASE_URL/health"
```

Then run the same initialize / tools/list / tools/call requests from the local test section.

> Note: On free instances, first request may be slow due to cold start.

## NPM scripts

- `npm run dev` - Run TypeScript server directly with `tsx`
- `npm run build` - Compile to `dist/`
- `npm start` - Run compiled server (`dist/server.js`)

## Project structure

```text
src/
  server.ts
  services/
    task.service.ts
  tools/
    task/
      create-task.tool.ts
      get-tasks.tool.ts
      update-task.tool.ts
      delete-task.tool.ts
  data/
    tasks.json
```

## Troubleshooting

- Always send `Accept: application/json, text/event-stream`.
- Always call `initialize` first and reuse `Mcp-Session-Id` for follow-up requests.
- Use `curl -N` so SSE responses are not buffered.
- If session errors occur, initialize again to get a fresh session ID.

## Safety and Design Considerations

This project is designed as a demonstration of MCP tool architecture and safety patterns. There are a few important limitations to be aware of:

- The data store uses a local JSON file (`src/data/tasks.json`). In development environments (like Cursor), the AI agent may have direct file system access and can bypass MCP tools.
- Tool-level safeguards (like confirmation flags and blocking bulk delete) only apply when the agent uses MCP tools. They do not prevent direct file manipulation.

### How this would be handled in production

In a real-world system, this risk is mitigated by:

- Using a remote database (PostgreSQL, DynamoDB, etc.) instead of local files.
- Exposing all operations through secured APIs.
- Enforcing authentication and authorization (JWT, roles).
- Disabling direct file system access for the agent.
- Adding audit logs for all destructive operations.

### Key Design Principle

MCP tools should be the _only_ interface to the system. All sensitive operations must go through controlled, validated, and authenticated endpoints.

This project demonstrates:

- Structured tool design using JSON schema (Zod)
- Safe handling of destructive operations (confirmation required)
- Clear separation between tool layer and service layer
- Awareness of agent behavior and potential bypass paths
