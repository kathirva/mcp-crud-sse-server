import { randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";

// Absolute path to the JSON file used as a simple data store
const DATA_FILE = path.join(process.cwd(), "src/data/tasks.json");

// Task domain model
// Represents a single task entity stored in the system
export type Task = {
  id: string;
  title: string;
  description?: string;
  status: "pending" | "completed";
  createdAt: string;
};

// Read all tasks from the JSON file
// If file does not exist or is empty, return an empty array
async function readTasks(): Promise<Task[]> {
  try {
    const data = await fs.readFile(DATA_FILE, "utf-8");
    return JSON.parse(data);
  } catch {
    // Safe fallback for first-time run or missing file
    return [];
  }
}

// Write all tasks back to the JSON file
// Ensures directory exists before writing
async function writeTasks(tasks: Task[]) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(tasks, null, 2));
}

// Create a new task
// Generates a unique ID and persists the task
export async function createTask(input: {
  title: string;
  description?: string;
}): Promise<Task> {
  // Load existing tasks
  const tasks = await readTasks();

  const description = input.description;

  // Construct new task object
  const newTask: Task = {
    id: randomUUID(),
    title: input.title,
    status: "pending",
    createdAt: new Date().toISOString(),

    // Only include description if provided
    ...(description !== undefined ? { description } : {}),
  };

  // Persist task
  tasks.push(newTask);
  await writeTasks(tasks);

  return newTask;
}

// Retrieve all tasks
// Returns the full list from storage
export async function getTasks(): Promise<Task[]> {
  return await readTasks();
}

// Update an existing task
// Supports partial updates (title, description, status)
export async function updateTask(input: {
  id: string;
  title?: string;
  description?: string;
  status?: "pending" | "completed";
}): Promise<Task> {
  // Load existing tasks
  const tasks = await readTasks();

  // Find task index by ID
  const index = tasks.findIndex((t) => t.id === input.id);

  if (index === -1) {
    throw new Error("Task not found");
  }

  const existing = tasks[index]!;

  // Resolve description carefully to avoid overriding with undefined
  const description = input.description ?? existing.description;

  // Construct updated task while preserving required fields
  const updated: Task = {
    id: existing.id,
    title: input.title ?? existing.title,
    status: input.status ?? existing.status,
    createdAt: existing.createdAt,

    // Only include description if it exists
    ...(description !== undefined ? { description } : {}),
  };

  // Persist update
  tasks[index] = updated;
  await writeTasks(tasks);

  return updated;
}

// Delete a task by ID
// Removes the task from storage
export async function deleteTask(id: string): Promise<{ success: boolean }> {
  // Load existing tasks
  const tasks = await readTasks();

  // Filter out the task to be deleted
  const filtered = tasks.filter((t) => t.id !== id);

  if (filtered.length === tasks.length) {
    throw new Error("Task not found");
  }

  // Persist updated list
  await writeTasks(filtered);

  return { success: true };
}
