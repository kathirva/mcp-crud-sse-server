import http from "http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { randomUUID } from "node:crypto";

// Import task tools
import { createTaskTool } from "./tools/task/create-task.tool.js";
import { getTasksTool } from "./tools/task/get-tasks.tool.js";
import { updateTaskTool } from "./tools/task/update-task.tool.js";
import { deleteTaskTool } from "./tools/task/delete-task.tool.js";

// Create and configure MCP server
function createServer(): McpServer {
  const server = new McpServer({
    name: "mcp-crud-sse-server",
    version: "1.0.0",
  });

  // Register all CRUD tools
  server.registerTool(
    createTaskTool.name,
    {
      description: createTaskTool.description,
      inputSchema: createTaskTool.inputSchema,
    },
    createTaskTool.handler
  );

  server.registerTool(
    getTasksTool.name,
    {
      description: getTasksTool.description,
      inputSchema: getTasksTool.inputSchema,
    },
    getTasksTool.handler
  );

  server.registerTool(
    updateTaskTool.name,
    {
      description: updateTaskTool.description,
      inputSchema: updateTaskTool.inputSchema,
    },
    updateTaskTool.handler
  );

  server.registerTool(
    deleteTaskTool.name,
    {
      description: deleteTaskTool.description,
      inputSchema: deleteTaskTool.inputSchema,
    },
    deleteTaskTool.handler
  );

  return server;
}

type SessionContext = {
  server: McpServer;
  transport: StreamableHTTPServerTransport;
};

// Start HTTP server and attach MCP transport
async function startServer() {
  const PORT = process.env.PORT || 3000;
  const sessions = new Map<string, SessionContext>();

  // Create a fresh MCP server + transport per session.
  async function createSessionContext(): Promise<SessionContext> {
    const server = createServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      onsessioninitialized: (sessionId) => {
        sessions.set(sessionId, { server, transport });
      },
    });

    transport.onclose = () => {
      if (transport.sessionId) {
        sessions.delete(transport.sessionId);
      }
    };

    await server.connect(transport as Parameters<typeof server.connect>[0]);
    return { server, transport };
  }

  // Create HTTP server
  const httpServer = http.createServer((req, res) => {
    // Health check endpoint
    if (req.url === "/health" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
      return;
    }

    // MCP endpoint (handles tool calls + SSE streaming)
    if (req.url === "/mcp") {
      const sessionIdHeader = req.headers["mcp-session-id"];
      const sessionId =
        typeof sessionIdHeader === "string" ? sessionIdHeader : undefined;

      const handleMcpRequest = async () => {
        // If a session id is present, route request to that session transport.
        if (sessionId) {
          const existingSession = sessions.get(sessionId);
          if (!existingSession) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(
              JSON.stringify({
                jsonrpc: "2.0",
                error: {
                  code: -32000,
                  message: "Invalid or expired MCP session",
                },
                id: null,
              })
            );
            return;
          }

          await existingSession.transport.handleRequest(req, res);
          return;
        }

        // No session id means this should be a new initialize flow.
        const newSession = await createSessionContext();
        await newSession.transport.handleRequest(req, res);
      };

      handleMcpRequest().catch((error: unknown) => {
        console.error("MCP error:", error);

        if (!res.headersSent) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              error:
                error instanceof Error
                  ? error.message
                  : "Internal Server Error",
            })
          );
        }
      });
      return;
    }

    // Default 404 handler
    res.writeHead(404);
    res.end();
  });

  httpServer.listen(PORT, () => {
    console.log(`MCP HTTP server running on port ${PORT}`);
  });
}

// Entry point
startServer();
