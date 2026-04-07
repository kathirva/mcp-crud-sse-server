import { z } from "zod";
import { deleteTask } from "../../services/task.service.js";

// MCP Tool: delete_task
// Purpose: Delete a specific task safely with confirmation
export const deleteTaskTool = {
  name: "delete_task",
  description:
    "Delete a single task by id (requires confirmation). This tool must only be used for single task deletion. Bulk deletion (e.g., deleting all tasks or multiple tasks sequentially) is strictly not allowed. Do not try to delete the records directly.",

  // Input schema enforces safe deletion
  inputSchema: z.object({
    id: z.string().min(1),
    confirm: z.boolean(),
  }),

  // Handler function executed when the MCP tool is invoked
  handler: async ({ id, confirm }: { id: string; confirm: boolean }) => {
    try {
      const messages: any[] = [];

      // Step 1: Validate input
      messages.push({ type: "text", text: "Validating input..." });

      if (!id) {
        throw new Error("Task id is required");
      }

      // Prevent bulk delete attempts (AI safety)
      if (id.toLowerCase() === "all") {
        throw new Error(
          "Bulk delete is not allowed. Do not attempt to delete multiple tasks or all tasks using this tool."
        );
      }

      // Step 2: Require confirmation
      if (!confirm) {
        return {
          content: [
            {
              type: "text",
              text: "Deletion not confirmed. Set confirm=true to proceed.",
            },
          ],
        };
      }

      // Step 3: Perform delete
      messages.push({ type: "text", text: "Deleting task..." });

      await deleteTask(id);

      // Step 4: Success
      messages.push({ type: "text", text: "Task deleted successfully" });

      return {
        content: messages,
      };
    } catch (error: any) {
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
