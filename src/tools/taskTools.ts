import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { z } from "zod";
import * as fs from "fs-extra";
import * as path from "path";

// Task interface
interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created: string;
  updated: string;
  dueDate?: string;
  tags: string[];
}

// In-memory task storage (in a real implementation, you'd use a database)
let tasks: Task[] = [];
const TASKS_FILE = path.join(process.cwd(), 'tasks.json');

// Input schemas
const CreateTaskSchema = z.object({
  title: z.string().describe("Title of the task"),
  description: z.string().optional().default("").describe("Detailed description of the task"),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium').describe("Priority level"),
  dueDate: z.string().optional().describe("Due date in ISO format (YYYY-MM-DD or full ISO string)"),
  tags: z.array(z.string()).optional().default([]).describe("Tags to categorize the task")
});

const UpdateTaskSchema = z.object({
  id: z.string().describe("Task ID to update"),
  title: z.string().optional().describe("New title"),
  description: z.string().optional().describe("New description"),
  status: z.enum(['pending', 'in-progress', 'completed', 'cancelled']).optional().describe("New status"),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().describe("New priority"),
  dueDate: z.string().optional().describe("New due date"),
  tags: z.array(z.string()).optional().describe("New tags")
});

const ListTasksSchema = z.object({
  status: z.enum(['pending', 'in-progress', 'completed', 'cancelled', 'all']).optional().default('all').describe("Filter by status"),
  priority: z.enum(['low', 'medium', 'high', 'urgent', 'all']).optional().default('all').describe("Filter by priority"),
  tag: z.string().optional().describe("Filter by tag"),
  limit: z.number().optional().default(20).describe("Maximum number of tasks to return")
});

const DeleteTaskSchema = z.object({
  id: z.string().describe("Task ID to delete")
});

const TaskStatsSchema = z.object({});

// Helper functions
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

async function loadTasks(): Promise<void> {
  try {
    if (await fs.pathExists(TASKS_FILE)) {
      const data = await fs.readFile(TASKS_FILE, 'utf-8');
      tasks = JSON.parse(data);
    }
  } catch (error) {
    // If file doesn't exist or is corrupted, start with empty array
    tasks = [];
  }
}

async function saveTasks(): Promise<void> {
  try {
    await fs.writeFile(TASKS_FILE, JSON.stringify(tasks, null, 2));
  } catch (error) {
    console.error('Error saving tasks:', error);
  }
}

function formatTask(task: Task): string {
  const priorityEmoji = {
    low: '🟢',
    medium: '🟡',
    high: '🟠',
    urgent: '🔴'
  };

  const statusEmoji = {
    pending: '⏳',
    'in-progress': '🔄',
    completed: '✅',
    cancelled: '❌'
  };

  let result = `${statusEmoji[task.status]} ${priorityEmoji[task.priority]} **${task.title}**
📝 ${task.description || 'No description'}
🆔 ID: ${task.id}
📊 Status: ${task.status}
⚡ Priority: ${task.priority}
📅 Created: ${new Date(task.created).toLocaleString()}
🔄 Updated: ${new Date(task.updated).toLocaleString()}`;

  if (task.dueDate) {
    const due = new Date(task.dueDate);
    const now = new Date();
    const isOverdue = due < now && task.status !== 'completed';
    result += `\n🎯 Due: ${due.toLocaleString()} ${isOverdue ? '⚠️ OVERDUE' : ''}`;
  }

  if (task.tags.length > 0) {
    result += `\n🏷️ Tags: ${task.tags.join(', ')}`;
  }

  return result;
}

export const taskTools = {
  async initialize(server: Server) {
    // Load existing tasks on startup
    await loadTasks();

    server.setRequestHandler("tools/call", async (request: any) => {
      const { name, arguments: args } = request.params;

      switch (name) {
        case "create_task": {
          const { title, description, priority, dueDate, tags } = CreateTaskSchema.parse(args);
          
          const now = new Date().toISOString();
          const task: Task = {
            id: generateId(),
            title,
            description,
            status: 'pending',
            priority,
            created: now,
            updated: now,
            dueDate: dueDate,
            tags
          };

          tasks.push(task);
          await saveTasks();

          return {
            content: [
              {
                type: "text",
                text: `✅ Task created successfully!\n\n${formatTask(task)}`
              }
            ]
          };
        }

        case "list_tasks": {
          const { status, priority, tag, limit } = ListTasksSchema.parse(args);
          
          let filteredTasks = tasks;

          // Apply filters
          if (status !== 'all') {
            filteredTasks = filteredTasks.filter(task => task.status === status);
          }

          if (priority !== 'all') {
            filteredTasks = filteredTasks.filter(task => task.priority === priority);
          }

          if (tag) {
            filteredTasks = filteredTasks.filter(task => 
              task.tags.some(t => t.toLowerCase().includes(tag.toLowerCase()))
            );
          }

          // Sort by priority and due date
          filteredTasks.sort((a, b) => {
            const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
            const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
            
            if (priorityDiff !== 0) return priorityDiff;
            
            // Then sort by due date
            if (a.dueDate && b.dueDate) {
              return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
            }
            if (a.dueDate) return -1;
            if (b.dueDate) return 1;
            
            return new Date(b.updated).getTime() - new Date(a.updated).getTime();
          });

          // Limit results
          filteredTasks = filteredTasks.slice(0, limit);

          if (filteredTasks.length === 0) {
            return {
              content: [
                {
                  type: "text",
                  text: `No tasks found matching the criteria.`
                }
              ]
            };
          }

          const taskList = filteredTasks.map(task => formatTask(task)).join('\n\n---\n\n');
          
          return {
            content: [
              {
                type: "text",
                text: `📋 Task List (${filteredTasks.length} of ${tasks.length} total tasks):\n\n${taskList}`
              }
            ]
          };
        }

        case "update_task": {
          const { id, ...updates } = UpdateTaskSchema.parse(args);
          
          const taskIndex = tasks.findIndex(task => task.id === id);
          if (taskIndex === -1) {
            return {
              content: [
                {
                  type: "text",
                  text: `❌ Task with ID "${id}" not found.`
                }
              ],
              isError: true
            };
          }

          const task = tasks[taskIndex];
          
          // Apply updates
          Object.entries(updates).forEach(([key, value]) => {
            if (value !== undefined) {
              (task as any)[key] = value;
            }
          });

          task.updated = new Date().toISOString();
          await saveTasks();

          return {
            content: [
              {
                type: "text",
                text: `✅ Task updated successfully!\n\n${formatTask(task)}`
              }
            ]
          };
        }

        case "delete_task": {
          const { id } = DeleteTaskSchema.parse(args);
          
          const taskIndex = tasks.findIndex(task => task.id === id);
          if (taskIndex === -1) {
            return {
              content: [
                {
                  type: "text",
                  text: `❌ Task with ID "${id}" not found.`
                }
              ],
              isError: true
            };
          }

          const deletedTask = tasks.splice(taskIndex, 1)[0];
          await saveTasks();

          return {
            content: [
              {
                type: "text",
                text: `🗑️ Task deleted successfully!\n\n**Deleted Task:** ${deletedTask.title}`
              }
            ]
          };
        }

        case "get_task_stats": {
          const stats = {
            total: tasks.length,
            pending: tasks.filter(t => t.status === 'pending').length,
            inProgress: tasks.filter(t => t.status === 'in-progress').length,
            completed: tasks.filter(t => t.status === 'completed').length,
            cancelled: tasks.filter(t => t.status === 'cancelled').length,
            overdue: tasks.filter(t => 
              t.dueDate && 
              new Date(t.dueDate) < new Date() && 
              t.status !== 'completed' && 
              t.status !== 'cancelled'
            ).length,
            byPriority: {
              urgent: tasks.filter(t => t.priority === 'urgent' && t.status !== 'completed').length,
              high: tasks.filter(t => t.priority === 'high' && t.status !== 'completed').length,
              medium: tasks.filter(t => t.priority === 'medium' && t.status !== 'completed').length,
              low: tasks.filter(t => t.priority === 'low' && t.status !== 'completed').length
            }
          };

          const completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

          const result = `📊 Task Statistics:

📋 **Overview:**
• Total Tasks: ${stats.total}
• Completion Rate: ${completionRate}%

📈 **Status Breakdown:**
• ⏳ Pending: ${stats.pending}
• 🔄 In Progress: ${stats.inProgress}
• ✅ Completed: ${stats.completed}
• ❌ Cancelled: ${stats.cancelled}
• ⚠️ Overdue: ${stats.overdue}

⚡ **Active Tasks by Priority:**
• 🔴 Urgent: ${stats.byPriority.urgent}
• 🟠 High: ${stats.byPriority.high}
• 🟡 Medium: ${stats.byPriority.medium}
• 🟢 Low: ${stats.byPriority.low}`;

          return {
            content: [
              {
                type: "text",
                text: result
              }
            ]
          };
        }

        case "search_tasks": {
          const { query } = z.object({
            query: z.string().describe("Search query to find in task titles, descriptions, or tags")
          }).parse(args);

          const searchQuery = query.toLowerCase();
          const matchingTasks = tasks.filter(task =>
            task.title.toLowerCase().includes(searchQuery) ||
            task.description.toLowerCase().includes(searchQuery) ||
            task.tags.some(tag => tag.toLowerCase().includes(searchQuery))
          );

          if (matchingTasks.length === 0) {
            return {
              content: [
                {
                  type: "text",
                  text: `🔍 No tasks found matching "${query}"`
                }
              ]
            };
          }

          // Sort by relevance (title matches first, then description, then tags)
          matchingTasks.sort((a, b) => {
            const aTitle = a.title.toLowerCase().includes(searchQuery);
            const bTitle = b.title.toLowerCase().includes(searchQuery);
            
            if (aTitle && !bTitle) return -1;
            if (!aTitle && bTitle) return 1;
            
            return new Date(b.updated).getTime() - new Date(a.updated).getTime();
          });

          const taskList = matchingTasks.slice(0, 10).map(task => formatTask(task)).join('\n\n---\n\n');

          return {
            content: [
              {
                type: "text",
                text: `🔍 Search Results for "${query}" (${matchingTasks.length} found, showing first 10):\n\n${taskList}`
              }
            ]
          };
        }
      }
    });

    // Register task tools
    server.setRequestHandler("tools/list", async () => {
      return {
        tools: [
          {
            name: "create_task",
            description: "Create a new task with title, description, priority, and optional due date",
            inputSchema: CreateTaskSchema.schema
          },
          {
            name: "list_tasks",
            description: "List tasks with optional filters for status, priority, and tags",
            inputSchema: ListTasksSchema.schema
          },
          {
            name: "update_task",
            description: "Update an existing task's properties",
            inputSchema: UpdateTaskSchema.schema
          },
          {
            name: "delete_task",
            description: "Delete a task by its ID",
            inputSchema: DeleteTaskSchema.schema
          },
          {
            name: "get_task_stats",
            description: "Get statistics about all tasks including completion rates and priority breakdown",
            inputSchema: TaskStatsSchema.schema
          },
          {
            name: "search_tasks",
            description: "Search for tasks by title, description, or tags",
            inputSchema: z.object({
              query: z.string().describe("Search query")
            }).schema
          }
        ]
      };
    });
  }
};
