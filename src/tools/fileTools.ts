import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { z } from "zod";
import * as fs from "fs-extra";
import * as path from "path";

// Input schemas
const ReadFileSchema = z.object({
  filePath: z.string().describe("Path to the file to read")
});

const WriteFileSchema = z.object({
  filePath: z.string().describe("Path to the file to write"),
  content: z.string().describe("Content to write to the file"),
  overwrite: z.boolean().optional().default(false).describe("Whether to overwrite existing file")
});

const ListDirectorySchema = z.object({
  directoryPath: z.string().describe("Path to the directory to list"),
  recursive: z.boolean().optional().default(false).describe("Whether to list recursively"),
  includeHidden: z.boolean().optional().default(false).describe("Whether to include hidden files")
});

const CreateDirectorySchema = z.object({
  directoryPath: z.string().describe("Path to the directory to create"),
  recursive: z.boolean().optional().default(true).describe("Whether to create parent directories")
});

const MoveFileSchema = z.object({
  sourcePath: z.string().describe("Source file path"),
  destinationPath: z.string().describe("Destination file path"),
  overwrite: z.boolean().optional().default(false).describe("Whether to overwrite existing file")
});

const DeleteFileSchema = z.object({
  filePath: z.string().describe("Path to the file or directory to delete"),
  recursive: z.boolean().optional().default(false).describe("Whether to delete directories recursively")
});

const SearchFilesSchema = z.object({
  directory: z.string().describe("Directory to search in"),
  pattern: z.string().describe("Search pattern (supports wildcards)"),
  contentSearch: z.string().optional().describe("Search for content within files"),
  maxResults: z.number().optional().default(50).describe("Maximum number of results to return")
});

const GetFileInfoSchema = z.object({
  filePath: z.string().describe("Path to get information about")
});

export const fileTools = {
  async initialize(server: Server) {
    // Register the tools/list handler first
    server.setRequestHandler({
      method: "tools/list"
    }, async () => {
      return {
        tools: [
          {
            name: "read_file",
            description: "Read the contents of a file",
            inputSchema: {
              type: "object",
              properties: {
                filePath: {
                  type: "string",
                  description: "Path to the file to read"
                }
              },
              required: ["filePath"]
            }
          },
          {
            name: "write_file",
            description: "Write content to a file",
            inputSchema: {
              type: "object",
              properties: {
                filePath: {
                  type: "string",
                  description: "Path to the file to write"
                },
                content: {
                  type: "string",
                  description: "Content to write to the file"
                },
                overwrite: {
                  type: "boolean",
                  description: "Whether to overwrite existing file",
                  default: false
                }
              },
              required: ["filePath", "content"]
            }
          },
          {
            name: "list_directory",
            description: "List contents of a directory",
            inputSchema: {
              type: "object",
              properties: {
                directoryPath: {
                  type: "string",
                  description: "Path to the directory to list"
                },
                recursive: {
                  type: "boolean",
                  description: "Whether to list recursively",
                  default: false
                },
                includeHidden: {
                  type: "boolean",
                  description: "Whether to include hidden files",
                  default: false
                }
              },
              required: ["directoryPath"]
            }
          },
          {
            name: "create_directory",
            description: "Create a new directory",
            inputSchema: {
              type: "object",
              properties: {
                directoryPath: {
                  type: "string",
                  description: "Path to the directory to create"
                },
                recursive: {
                  type: "boolean",
                  description: "Whether to create parent directories",
                  default: true
                }
              },
              required: ["directoryPath"]
            }
          },
          {
            name: "move_file",
            description: "Move or rename a file",
            inputSchema: {
              type: "object",
              properties: {
                sourcePath: {
                  type: "string",
                  description: "Current path of the file"
                },
                destinationPath: {
                  type: "string",
                  description: "New path for the file"
                },
                overwrite: {
                  type: "boolean",
                  description: "Whether to overwrite if destination exists",
                  default: false
                }
              },
              required: ["sourcePath", "destinationPath"]
            }
          },
          {
            name: "delete_file",
            description: "Delete a file or directory",
            inputSchema: {
              type: "object",
              properties: {
                filePath: {
                  type: "string",
                  description: "Path to the file or directory to delete"
                },
                recursive: {
                  type: "boolean",
                  description: "Whether to delete directories recursively",
                  default: false
                }
              },
              required: ["filePath"]
            }
          },
          {
            name: "search_files",
            description: "Search for files in a directory",
            inputSchema: {
              type: "object",
              properties: {
                directory: {
                  type: "string",
                  description: "Directory to search in"
                },
                pattern: {
                  type: "string",
                  description: "Search pattern (supports wildcards)"
                },
                contentSearch: {
                  type: "string",
                  description: "Search for content within files"
                },
                maxResults: {
                  type: "number",
                  description: "Maximum number of results",
                  default: 50
                }
              },
              required: ["directory", "pattern"]
            }
          },
          {
            name: "get_file_info",
            description: "Get detailed information about a file",
            inputSchema: {
              type: "object",
              properties: {
                filePath: {
                  type: "string",
                  description: "Path to get information about"
                }
              },
              required: ["filePath"]
            }
          }
        ]
      };
    });

    // Register the tools/call handler
    server.setRequestHandler({
      method: "tools/call"
    }, async (request: any) => {
      const { name, arguments: args } = request.params;

      switch (name) {
        case "read_file": {
          const { filePath } = ReadFileSchema.parse(args);
          
          try {
            const absolutePath = path.resolve(filePath);
            const content = await fs.readFile(absolutePath, 'utf-8');
            const stats = await fs.stat(absolutePath);
            
            return {
              content: [
                {
                  type: "text",
                  text: `File: ${absolutePath}\nSize: ${stats.size} bytes\nLast modified: ${stats.mtime.toISOString()}\n\nContent:\n${content}`
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error reading file: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "write_file": {
          const { filePath, content, overwrite } = WriteFileSchema.parse(args);
          
          try {
            const absolutePath = path.resolve(filePath);
            
            // Check if file exists and overwrite is false
            if (!overwrite && await fs.pathExists(absolutePath)) {
              return {
                content: [
                  {
                    type: "text",
                    text: `File already exists: ${absolutePath}. Use overwrite=true to overwrite.`
                  }
                ],
                isError: true
              };
            }
            
            // Ensure directory exists
            await fs.ensureDir(path.dirname(absolutePath));
            
            await fs.writeFile(absolutePath, content, 'utf-8');
            
            return {
              content: [
                {
                  type: "text",
                  text: `Successfully wrote ${content.length} characters to ${absolutePath}`
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error writing file: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "list_directory": {
          const { directoryPath, recursive, includeHidden } = ListDirectorySchema.parse(args);
          
          try {
            const absolutePath = path.resolve(directoryPath);
            const result: string[] = [];
            
            const listFiles = async (dir: string, depth = 0) => {
              const items = await fs.readdir(dir, { withFileTypes: true });
              
              for (const item of items) {
                if (!includeHidden && item.name.startsWith('.')) continue;
                
                const fullPath = path.join(dir, item.name);
                const relativePath = path.relative(absolutePath, fullPath);
                const indent = '  '.repeat(depth);
                
                if (item.isDirectory()) {
                  result.push(`${indent}📁 ${relativePath}/`);
                  if (recursive) {
                    await listFiles(fullPath, depth + 1);
                  }
                } else {
                  const stats = await fs.stat(fullPath);
                  result.push(`${indent}📄 ${relativePath} (${stats.size} bytes)`);
                }
              }
            };
            
            await listFiles(absolutePath);
            
            return {
              content: [
                {
                  type: "text",
                  text: `Directory listing for ${absolutePath}:\n\n${result.join('\n')}`
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error listing directory: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "create_directory": {
          const { directoryPath, recursive } = CreateDirectorySchema.parse(args);
          
          try {
            const absolutePath = path.resolve(directoryPath);
            
            if (recursive) {
              await fs.ensureDir(absolutePath);
            } else {
              await fs.mkdir(absolutePath);
            }
            
            return {
              content: [
                {
                  type: "text",
                  text: `Successfully created directory: ${absolutePath}`
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error creating directory: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "move_file": {
          const { sourcePath, destinationPath, overwrite } = MoveFileSchema.parse(args);
          
          try {
            const absoluteSource = path.resolve(sourcePath);
            const absoluteDestination = path.resolve(destinationPath);
            
            if (!overwrite && await fs.pathExists(absoluteDestination)) {
              return {
                content: [
                  {
                    type: "text",
                    text: `Destination already exists: ${absoluteDestination}. Use overwrite=true to overwrite.`
                  }
                ],
                isError: true
              };
            }
            
            await fs.move(absoluteSource, absoluteDestination, { overwrite });
            
            return {
              content: [
                {
                  type: "text",
                  text: `Successfully moved ${absoluteSource} to ${absoluteDestination}`
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error moving file: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "delete_file": {
          const { filePath, recursive } = DeleteFileSchema.parse(args);
          
          try {
            const absolutePath = path.resolve(filePath);
            const stats = await fs.stat(absolutePath);
            
            if (stats.isDirectory() && !recursive) {
              return {
                content: [
                  {
                    type: "text",
                    text: `Cannot delete directory without recursive=true: ${absolutePath}`
                  }
                ],
                isError: true
              };
            }
            
            await fs.remove(absolutePath);
            
            return {
              content: [
                {
                  type: "text",
                  text: `Successfully deleted: ${absolutePath}`
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error deleting file: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "search_files": {
          const { directory, pattern, contentSearch, maxResults } = SearchFilesSchema.parse(args);
          
          try {
            const absolutePath = path.resolve(directory);
            const results: string[] = [];
            
            const searchInDirectory = async (dir: string) => {
              if (results.length >= maxResults) return;
              
              const items = await fs.readdir(dir, { withFileTypes: true });
              
              for (const item of items) {
                if (results.length >= maxResults) break;
                
                const fullPath = path.join(dir, item.name);
                const relativePath = path.relative(absolutePath, fullPath);
                
                // Check filename pattern
                const matchesPattern = pattern === "*" || 
                  item.name.toLowerCase().includes(pattern.toLowerCase()) ||
                  item.name.match(new RegExp(pattern.replace(/\*/g, '.*'), 'i'));
                
                if (matchesPattern) {
                  if (item.isFile()) {
                    let match = `📄 ${relativePath}`;
                    
                    // Search content if specified
                    if (contentSearch) {
                      try {
                        const content = await fs.readFile(fullPath, 'utf-8');
                        if (content.toLowerCase().includes(contentSearch.toLowerCase())) {
                          match += ` (contains "${contentSearch}")`;
                        } else {
                          continue; // Skip if content doesn't match
                        }
                      } catch {
                        // Skip files that can't be read as text
                        if (!matchesPattern) continue;
                      }
                    }
                    
                    results.push(match);
                  } else if (item.isDirectory()) {
                    results.push(`📁 ${relativePath}/`);
                    await searchInDirectory(fullPath);
                  }
                } else if (item.isDirectory()) {
                  await searchInDirectory(fullPath);
                }
              }
            };
            
            await searchInDirectory(absolutePath);
            
            return {
              content: [
                {
                  type: "text",
                  text: `Search results in ${absolutePath}:\nPattern: ${pattern}${contentSearch ? `, Content: "${contentSearch}"` : ''}\n\n${results.join('\n')}\n\nFound ${results.length} matches (limit: ${maxResults})`
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error searching files: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "get_file_info": {
          const { filePath } = GetFileInfoSchema.parse(args);
          
          try {
            const absolutePath = path.resolve(filePath);
            const stats = await fs.stat(absolutePath);
            
            const info = {
              path: absolutePath,
              name: path.basename(absolutePath),
              extension: path.extname(absolutePath),
              size: stats.size,
              type: stats.isDirectory() ? 'directory' : stats.isFile() ? 'file' : 'other',
              created: stats.birthtime.toISOString(),
              modified: stats.mtime.toISOString(),
              accessed: stats.atime.toISOString(),
              permissions: stats.mode.toString(8),
              isReadable: stats.mode & 0o444 ? true : false,
              isWritable: stats.mode & 0o222 ? true : false,
              isExecutable: stats.mode & 0o111 ? true : false
            };
            
            return {
              content: [
                {
                  type: "text",
                  text: `File Information:\n${JSON.stringify(info, null, 2)}`
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error getting file info: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }
      }
    });

  }
};
