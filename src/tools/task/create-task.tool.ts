import { z } from "zod";
import { createTask } from "../../services/task.service.js";

// MCP Tool: create_task
// Purpose: Create a new task and persist it to the data store
export const createTaskTool = {
  name: "create_task",
  description: "Create a new task",

  // Input schema defines the expected parameters for the tool
  inputSchema: z.object({
    title: z.string().min(1),
    description: z.string().optional(),
  }),

  // Handler function executed when the MCP tool is invoked
  handler: async ({
    title,
    description,
  }: {
    title: string;
    description?: string | undefined;
  }) => {
    try {
      // Collect step-by-step messages (useful for SSE streaming)
      const messages: any[] = [];

      // Step 1: Validate input
      messages.push({ type: "text", text: "Validating input..." });

      if (!title) {
        throw new Error("Title is required");
      }

      // Step 2: Prepare payload for service layer
      // Only include description if it is provided
      const taskInput =
        description !== undefined ? { title, description } : { title };

      // Step 3: Create task via service (persists to JSON storage)
      messages.push({ type: "text", text: "Creating task..." });

      const task = await createTask(taskInput);

      // Step 4: Indicate success
      messages.push({ type: "text", text: "Task created successfully" });

      // Return structured response with messages + final payload
      return {
        content: [
          ...messages,
          {
            type: "text",
            // Final payload: created task in readable JSON format
            text: JSON.stringify(task, null, 2),
          },
        ],
      };
    } catch (error: any) {
      // Handle and return errors in a structured format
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
