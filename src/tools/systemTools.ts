import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { z } from "zod";
import * as si from "systeminformation";
import * as os from "os";

// Input schemas
const SystemInfoSchema = z.object({
  category: z.enum(['cpu', 'memory', 'disk', 'network', 'system', 'processes', 'all']).optional().default('all').describe("Category of system information to retrieve")
});

const ProcessInfoSchema = z.object({
  pid: z.number().optional().describe("Specific process ID to get info about"),
  name: z.string().optional().describe("Process name to search for"),
  limit: z.number().optional().default(10).describe("Maximum number of processes to return")
});

const DiskUsageSchema = z.object({
  path: z.string().optional().default('/').describe("Path to check disk usage for")
});

const NetworkInfoSchema = z.object({
  interface: z.string().optional().describe("Specific network interface to get info about")
});

const ServiceStatusSchema = z.object({
  serviceName: z.string().describe("Name of the service to check")
});

// Helper functions
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${days}d ${hours}h ${minutes}m`;
}

export const systemTools = {
  async initialize(server: Server) {
    server.setRequestHandler("tools/call", async (request: any) => {
      const { name, arguments: args } = request.params;

      switch (name) {
        case "get_system_info": {
          const { category } = SystemInfoSchema.parse(args);
          
          try {
            let result = "System Information:\n\n";

            if (category === 'cpu' || category === 'all') {
              const cpu = await si.cpu();
              const cpuLoad = await si.currentLoad();
              const cpuTemp = await si.cpuTemperature();
              
              result += `🖥️ CPU Information:
• Brand: ${cpu.brand}
• Cores: ${cpu.cores} physical, ${cpu.physicalCores} logical
• Speed: ${cpu.speed} GHz (max: ${cpu.speedMax} GHz)
• Current Load: ${Math.round(cpuLoad.currentLoad)}%
• Temperature: ${cpuTemp.main ? `${cpuTemp.main}°C` : 'Not available'}

`;
            }

            if (category === 'memory' || category === 'all') {
              const mem = await si.mem();
              const memLayout = await si.memLayout();
              
              result += `💾 Memory Information:
• Total: ${formatBytes(mem.total)}
• Used: ${formatBytes(mem.used)} (${Math.round((mem.used / mem.total) * 100)}%)
• Free: ${formatBytes(mem.free)}
• Available: ${formatBytes(mem.available)}
• Memory Modules: ${memLayout.length}
• Memory Type: ${memLayout[0]?.type || 'Unknown'}

`;
            }

            if (category === 'disk' || category === 'all') {
              const disks = await si.fsSize();
              
              result += `💿 Disk Information:
`;
              disks.forEach(disk => {
                result += `• ${disk.fs}: ${formatBytes(disk.used)}/${formatBytes(disk.size)} (${Math.round(disk.use)}% used)
`;
              });
              result += '\n';
            }

            if (category === 'network' || category === 'all') {
              const networkInterfaces = await si.networkInterfaces();
              const networkStats = await si.networkStats();
              
              result += `🌐 Network Information:
`;
              networkInterfaces.forEach(iface => {
                if (iface.internal === false) {
                  result += `• ${iface.iface}: ${iface.ip4} (${iface.type})
`;
                }
              });
              
              if (networkStats.length > 0) {
                const primaryStat = networkStats[0];
                result += `• Primary Interface Stats:
  - RX: ${formatBytes(primaryStat.rx_bytes)}
  - TX: ${formatBytes(primaryStat.tx_bytes)}
`;
              }
              result += '\n';
            }

            if (category === 'system' || category === 'all') {
              const system = await si.system();
              const osInfo = await si.osInfo();
              const versions = await si.versions();
              
              result += `🖥️ System Information:
• Manufacturer: ${system.manufacturer}
• Model: ${system.model}
• OS: ${osInfo.distro} ${osInfo.release} (${osInfo.arch})
• Kernel: ${osInfo.kernel}
• Uptime: ${formatUptime(osInfo.uptime)}
• Node.js: ${versions.node}
• NPM: ${versions.npm}

`;
            }

            if (category === 'processes' || category === 'all') {
              const processes = await si.processes();
              const topProcesses = processes.list
                .filter(p => p.cpu > 0)
                .sort((a, b) => b.cpu - a.cpu)
                .slice(0, 5);
              
              result += `⚙️ Top CPU Processes:
`;
              topProcesses.forEach(proc => {
                result += `• ${proc.name}: ${proc.cpu.toFixed(1)}% CPU, ${formatBytes(proc.mem * 1024)}
`;
              });
            }

            return {
              content: [
                {
                  type: "text",
                  text: result
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error getting system information: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "get_process_info": {
          const { pid, name, limit } = ProcessInfoSchema.parse(args);
          
          try {
            const processes = await si.processes();
            let filteredProcesses = processes.list;

            if (pid) {
              filteredProcesses = filteredProcesses.filter(p => p.pid === pid);
            } else if (name) {
              filteredProcesses = filteredProcesses.filter(p => 
                p.name.toLowerCase().includes(name.toLowerCase()) ||
                p.command.toLowerCase().includes(name.toLowerCase())
              );
            }

            // Sort by CPU usage and limit results
            filteredProcesses = filteredProcesses
              .sort((a, b) => b.cpu - a.cpu)
              .slice(0, limit);

            if (filteredProcesses.length === 0) {
              return {
                content: [
                  {
                    type: "text",
                    text: `No processes found${pid ? ` with PID ${pid}` : name ? ` matching "${name}"` : ''}`
                  }
                ]
              };
            }

            let result = `Process Information${pid ? ` for PID ${pid}` : name ? ` for "${name}"` : ''}:\n\n`;
            
            filteredProcesses.forEach(proc => {
              result += `📋 Process: ${proc.name}
• PID: ${proc.pid}
• Parent PID: ${proc.parentPid}
• CPU Usage: ${proc.cpu.toFixed(1)}%
• Memory: ${formatBytes(proc.mem * 1024)}
• Priority: ${proc.priority}
• State: ${proc.state}
• Started: ${proc.started}
• Command: ${proc.command}

`;
            });

            return {
              content: [
                {
                  type: "text",
                  text: result
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error getting process information: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "get_disk_usage": {
          const { path } = DiskUsageSchema.parse(args);
          
          try {
            const disks = await si.fsSize();
            const diskIO = await si.disksIO();
            
            let result = `Disk Usage Information:\n\n`;

            disks.forEach(disk => {
              result += `💿 ${disk.fs} (${disk.type})
• Mount: ${disk.mount}
• Size: ${formatBytes(disk.size)}
• Used: ${formatBytes(disk.used)} (${Math.round(disk.use)}%)
• Available: ${formatBytes(disk.available)}

`;
            });

            if (diskIO) {
              result += `📊 Disk I/O Statistics:
• Total Reads: ${diskIO.rIO || 0}
• Total Writes: ${diskIO.wIO || 0}
• Read Time: ${diskIO.tIO_r || 0}ms
• Write Time: ${diskIO.tIO_w || 0}ms
`;
            }

            return {
              content: [
                {
                  type: "text",
                  text: result
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error getting disk usage: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "get_network_info": {
          const { interface: interfaceName } = NetworkInfoSchema.parse(args);
          
          try {
            const networkInterfaces = await si.networkInterfaces();
            const networkStats = await si.networkStats();
            const networkConnections = await si.networkConnections();

            let result = `Network Information:\n\n`;

            // Filter interfaces if specified
            const interfaces = interfaceName 
              ? networkInterfaces.filter(iface => iface.iface === interfaceName)
              : networkInterfaces;

            if (interfaces.length === 0) {
              return {
                content: [
                  {
                    type: "text",
                    text: `No network interface found${interfaceName ? ` named "${interfaceName}"` : ''}`
                  }
                ]
              };
            }

            interfaces.forEach(iface => {
              result += `🌐 Interface: ${iface.iface}
• Type: ${iface.type}
• IPv4: ${iface.ip4}
• IPv6: ${iface.ip6}
• MAC: ${iface.mac}
• Internal: ${iface.internal}
• Virtual: ${iface.virtual}
• Speed: ${iface.speed ? `${iface.speed} Mbps` : 'Unknown'}

`;
            });

            // Network statistics
            const stats = interfaceName 
              ? networkStats.find(stat => stat.iface === interfaceName)
              : networkStats[0];

            if (stats) {
              result += `📊 Network Statistics (${stats.iface}):
• Bytes Received: ${formatBytes(stats.rx_bytes)}
• Bytes Transmitted: ${formatBytes(stats.tx_bytes)}
• Packets Received: ${stats.rx_sec}
• Packets Transmitted: ${stats.tx_sec}
• Errors: RX ${stats.rx_errors}, TX ${stats.tx_errors}
• Dropped: RX ${stats.rx_dropped}, TX ${stats.tx_dropped}

`;
            }

            // Active connections (limited to first 10)
            const activeConnections = networkConnections.slice(0, 10);
            if (activeConnections.length > 0) {
              result += `🔗 Active Network Connections (showing first 10):
`;
              activeConnections.forEach(conn => {
                result += `• ${conn.protocol}://${conn.localAddress}:${conn.localPort} → ${conn.peerAddress}:${conn.peerPort} (${conn.state})
`;
              });
            }

            return {
              content: [
                {
                  type: "text",
                  text: result
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error getting network information: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }

        case "get_performance_metrics": {
          try {
            const [cpu, mem, load, temp] = await Promise.all([
              si.cpu(),
              si.mem(),
              si.currentLoad(),
              si.cpuTemperature()
            ]);

            const performance = {
              timestamp: new Date().toISOString(),
              cpu: {
                brand: cpu.brand,
                cores: cpu.cores,
                usage: Math.round(load.currentLoad),
                temperature: temp.main || null
              },
              memory: {
                total: mem.total,
                used: mem.used,
                free: mem.free,
                usagePercent: Math.round((mem.used / mem.total) * 100)
              },
              load: {
                avgload: load.avgLoad,
                currentload: load.currentLoad,
                cpus: load.cpus?.map(cpu => ({
                  load: Math.round(cpu.load),
                  loadUser: Math.round(cpu.loadUser),
                  loadSystem: Math.round(cpu.loadSystem)
                }))
              }
            };

            const result = `📊 Performance Metrics (${performance.timestamp}):

🖥️ CPU Performance:
• Model: ${performance.cpu.brand}
• Cores: ${performance.cpu.cores}
• Overall Usage: ${performance.cpu.usage}%
• Temperature: ${performance.cpu.temperature ? `${performance.cpu.temperature}°C` : 'Not available'}

💾 Memory Performance:
• Total: ${formatBytes(performance.memory.total)}
• Used: ${formatBytes(performance.memory.used)} (${performance.memory.usagePercent}%)
• Free: ${formatBytes(performance.memory.free)}

⚡ Load Average:
• Current Load: ${Math.round(performance.load.currentload)}%
• 1min: ${performance.load.avgload}

🔧 Per-Core Usage:
${performance.load.cpus?.map((cpu, i) => 
  `• Core ${i}: ${cpu.load}% (User: ${cpu.loadUser}%, System: ${cpu.loadSystem}%)`
).join('\n') || 'Not available'}`;

            return {
              content: [
                {
                  type: "text",
                  text: result
                }
              ]
            };
          } catch (error: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `Error getting performance metrics: ${error.message}`
                }
              ],
              isError: true
            };
          }
        }
      }
    });

    // Register system tools
    server.setRequestHandler("tools/list", async () => {
      return {
        tools: [
          {
            name: "get_system_info",
            description: "Get comprehensive system information (CPU, memory, disk, network, etc.)",
            inputSchema: SystemInfoSchema.schema
          },
          {
            name: "get_process_info",
            description: "Get information about running processes",
            inputSchema: ProcessInfoSchema.schema
          },
          {
            name: "get_disk_usage",
            description: "Get disk usage information and statistics",
            inputSchema: DiskUsageSchema.schema
          },
          {
            name: "get_network_info",
            description: "Get network interface and connection information",
            inputSchema: NetworkInfoSchema.schema
          },
          {
            name: "get_performance_metrics",
            description: "Get real-time system performance metrics",
            inputSchema: z.object({}).schema
          }
        ]
      };
    });
  }
};
