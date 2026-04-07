import { z } from "zod";
import { updateTask } from "../../services/task.service.js";

// MCP Tool: update_task
// Purpose: Update an existing task (supports partial updates for title, description, status)
export const updateTaskTool = {
  name: "update_task",
  description: "Update an existing task",

  // Input schema defines required and optional fields for updating a task
  inputSchema: z.object({
    id: z.string().min(1),
    title: z.string().optional(),
    description: z.string().optional(),
    status: z.enum(["pending", "completed"]).optional(),
  }),

  // Handler function executed when the MCP tool is invoked
  handler: async ({
    id,
    title,
    description,
    status,
  }: {
    id: string;
    title?: string | undefined;
    description?: string | undefined;
    status?: "pending" | "completed" | undefined;
  }) => {
    try {
      // Collect step-by-step messages (useful for SSE streaming)
      const messages: any[] = [];

      // Step 1: Validate input
      messages.push({ type: "text", text: "Validating input..." });

      if (!id) {
        throw new Error("Task id is required");
      }

      // Step 2: Prepare update payload
      // Only include fields that are provided (partial update support)
      const updateInput = {
        id,
        ...(title !== undefined ? { title } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(status !== undefined ? { status } : {}),
      };

      // Step 3: Perform update via service layer
      messages.push({ type: "text", text: "Updating task..." });

      const updatedTask = await updateTask(updateInput);

      // Step 4: Indicate success
      messages.push({ type: "text", text: "Task updated successfully" });

      // Return structured response with messages + final payload
      return {
        content: [
          ...messages,
          {
            type: "text",
            // Final payload: updated task in readable JSON format
            text: JSON.stringify(updatedTask, null, 2),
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
