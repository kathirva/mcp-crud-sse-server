import { getTasks } from "../../services/task.service.js";
import { z } from "zod";

// MCP Tool: get_tasks
// Purpose: Fetch all tasks from the data store and return them in a structured format
export const getTasksTool = {
  name: "get_tasks",
  description: "Get all tasks",

  // No input required for this tool
  inputSchema: z.object({}),

  // Handler function executed when the MCP tool is called
  handler: async () => {
    try {
      // Collect step-by-step messages (useful for SSE streaming)
      const messages: any[] = [];

      // Step 1: Indicate that fetching has started
      messages.push({ type: "text", text: "Fetching tasks..." });

      // Fetch tasks from service layer (reads from JSON storage)
      const tasks = await getTasks();

      // Step 2: Indicate successful retrieval
      messages.push({ type: "text", text: "Tasks fetched successfully" });

      // Return structured response
      return {
        content: [
          ...messages,
          {
            type: "text",
            // Final payload: list of tasks in readable JSON format
            text: JSON.stringify(tasks, null, 2),
          },
        ],
      };
    } catch (error: any) {
      // Handle and return any errors in a structured way
      return {
        content: [
          {
            type: "text",
            text: `Error: ${error.message}`,
          },
        ],
      };
    }
  },
};
