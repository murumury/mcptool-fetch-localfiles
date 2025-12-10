# Local MCP Server

This is a local MCP server that provides tools to access your local file system. It exposes an SSE (Server-Sent Events) endpoint for LLMs to connect to.

## Prerequisites

- Node.js (v18 or higher recommended)
- `npm`

## Installation

1.  Clone this repository or navigate to the directory.
2.  Install dependencies:

    ```bash
    npm install
    ```

## Usage

### Starting the Server

You can start the server in development mode:

```bash
npm start
```

Or build and run:

```bash
npm run build
node dist/server.js
```

The server will run on port **3000** by default.

### Connecting an MCP Client

The server exposes an SSE endpoint at:
`http://localhost:3000/sse`

Configure your MCP client (e.g., in `claude_desktop_config.json` or your LLM tool settings) to use this SSE endpoint.

### Logging
The server logs all tool calls, arguments, and errors to `mcp-server.log` in the project root directory. It also prints logs to the console.

**Note:** This server allows read access to your local file system. Ensure you trust the client connecting to it.

## Available Tools

- `list_directory`: Lists files and subdirectories in a specified absolute path.
- `read_file`: Reads the content of a file at a specified absolute path.

## Security & Best Practices

**⚠️ IMPORTANT: This server allows extensive access to your local system. Use with caution.**

### Risks

1.  **Arbitrary File Access**: The tools (`list_directory`, `read_file`) accept absolute paths. A malicious or confused LLM could theoretically read any file your user account has access to (e.g., SSH keys, config files).
2.  **Network Exposure**: By default, `app.listen(3000)` might accept connections from other devices on your local network, depending on your OS firewall config. This could expose your files to others on the same Wi-Fi.
3.  **No Authentication**: There is no built-in auth mechanism. Rely on network isolation.

### Recommended Optimizations

If you plan to use this in a less trusted environment, consider adding:

1.  **Path Whitelisting**: Modify `resolvePath` in `src/server.ts` to throw an error if the path is not within a specific allowed directory (e.g., `process.cwd()`).
2.  **Bind to Localhost**: Change the listen command to explicitly bind to `127.0.0.1` only:
    ```typescript
    app.listen(3000, "127.0.0.1", () => { ... });
    ```
