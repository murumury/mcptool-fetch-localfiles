
import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { z } from "zod";
import fs from "fs/promises";
import path from "path";
import cors from "cors";

const app = express();
app.use(cors());

const server = new McpServer({
    name: "local-file-server",
    version: "1.0.0",
});

// Helper to validate and resolve path
// For this local tool, we allow access to the absolute path provided.
// In a real production env, we'd want to sandbox this.
const resolvePath = (inputPath: string) => {
    return path.resolve(inputPath);
};

// Logging helper
const LOG_FILE_PATH = path.join(process.cwd(), "mcp-server.log");

async function logToFile(message: string) {
    const timestamp = new Date().toISOString();
    const logLine = `[${timestamp}] ${message}\n`;
    try {
        await fs.appendFile(LOG_FILE_PATH, logLine, "utf-8");
    } catch (err) {
        console.error("Failed to write to log file:", err);
    }
}

server.tool(
    "list_directory",
    {
        path: z.string().describe("The absolute path to the directory to list"),
    },
    async ({ path: inputPath }) => {
        const msg = `Tool Call: list_directory | Path: ${inputPath}`;
        console.log(`[${new Date().toISOString()}] ${msg}`);
        await logToFile(msg);

        try {
            const fullPath = resolvePath(inputPath);
            const files = await fs.readdir(fullPath, { withFileTypes: true });

            const successMsg = `Success: Found ${files.length} files/dirs`;
            console.log(`  ${successMsg}`);
            await logToFile(`  ${successMsg}`);

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(
                            files.map((f) => ({
                                name: f.name,
                                isDirectory: f.isDirectory(),
                            })),
                            null,
                            2
                        ),
                    },
                ],
            };
        } catch (error: any) {
            const errorMsg = `Error: ${error.message}`;
            console.error(`  ${errorMsg}`);
            await logToFile(`  ${errorMsg}`);

            return {
                content: [
                    {
                        type: "text",
                        text: `Error listing directory: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    }
);

server.tool(
    "read_file",
    {
        path: z.string().describe("The absolute path to the file to read"),
    },
    async ({ path: inputPath }) => {
        const msg = `Tool Call: read_file | Path: ${inputPath}`;
        console.log(`[${new Date().toISOString()}] ${msg}`);
        await logToFile(msg);

        try {
            const fullPath = resolvePath(inputPath);
            const content = await fs.readFile(fullPath, "utf-8");

            const successMsg = `Success: Read ${content.length} bytes`;
            console.log(`  ${successMsg}`);
            await logToFile(`  ${successMsg}`);

            return {
                content: [
                    {
                        type: "text",
                        text: content,
                    },
                ],
            };
        } catch (error: any) {
            const errorMsg = `Error: ${error.message}`;
            console.error(`  ${errorMsg}`);
            await logToFile(`  ${errorMsg}`);

            return {
                content: [
                    {
                        type: "text",
                        text: `Error reading file: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    }
);

let transport: SSEServerTransport;

app.get("/sse", async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress;
    await logToFile(`New SSE connection from ${ip}`);
    transport = new SSEServerTransport("/messages", res);
    await server.connect(transport);
});

app.post("/messages", async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress;
    if (transport) {
        // Log the raw message type for visibility
        await logToFile(`Received MCP Message via POST /messages from ${ip}`);

        await transport.handlePostMessage(req, res);
    } else {
        await logToFile(`Error: Session not established (404 on /messages) from ${ip}`);
        res.status(404).send("Session not established");
    }
});

const PORT = 3000;
app.listen(PORT, async () => {
    console.log(`MCP Server is running on http://localhost:${PORT}`);
    console.log(`SSE Endpoint: http://localhost:${PORT}/sse`);
    await logToFile(`Server started on port ${PORT}`);
});
