# MCP Spec Architect

A Model Context Protocol (MCP) server that enables AI coding assistants to work with API specifications using a spec-driven development approach. This server provides tools for parsing, validating, generating code, and scaffolding routes from various specification formats including OpenAPI, GraphQL SDL, JSON Schema, AsyncAPI, and Protocol Buffers.

[![npm version](https://img.shields.io/npm/v/mcp-spec-architect.svg)](https://www.npmjs.com/package/mcp-spec-architect)
[![npm downloads](https://img.shields.io/npm/dm/mcp-spec-architect.svg)](https://www.npmjs.com/package/mcp-spec-architect)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/node/v/mcp-spec-architect.svg)](https://nodejs.org)

## Table of Contents

- [Features](#features)
- [Supported Specification Formats](#supported-specification-formats)
- [Quick Start](#quick-start)
- [Installation](#installation)
- [Configuration for AI Assistants](#configuration-for-ai-assistants)
  - [Claude Desktop](#claude-desktop)
  - [Cursor](#cursor)
  - [Trae](#trae)
  - [VS Code with GitHub Copilot](#vs-code-with-github-copilot)
- [Available Tools](#available-tools)
- [Usage Examples](#usage-examples)
  - [Parsing a Specification](#parsing-a-specification)
  - [Validating a Specification](#validating-a-specification)
  - [Generating Types](#generating-types)
  - [Scaffolding a Route Handler](#scaffolding-a-route-handler)
- [Environment Variables](#environment-variables)
- [Development](#development)
- [Contributing](#contributing)
- [License](#license)

## Features

The MCP Spec Architect server provides comprehensive tooling for spec-driven development workflows with AI coding assistants:

- **Parse Specifications**: Extract endpoints, schemas, and operations in a token-efficient format
- **Validate Specifications**: Check for correctness and best practices with detailed error reporting
- **Generate Types**: Create type definitions in TypeScript, Python, Go, Java, Rust, and C#
- **Scaffold Routes**: Generate route handlers for Express.js, FastAPI, NestJS, Spring Boot, and Gin
- **Manage Specs**: Create, update, and discover specification files across your project

## Supported Specification Formats

The server supports several popular specification formats for comprehensive coverage of different API paradigms:

| Format | Versions | Use Case |
|--------|----------|----------|
| OpenAPI (Swagger) | 2.0, 3.0 | REST API specifications |
| GraphQL SDL | - | GraphQL schema definitions |
| JSON Schema | Draft 4-2020 | Data validation schemas |
| AsyncAPI | 2.0 | Event-driven API specifications |
| Protocol Buffers | 3 | gRPC service definitions |

## Quick Start

The fastest way to get started with MCP Spec Architect is to install it via npm and configure your AI assistant:

```bash
# Install globally or in your project
npm install -g mcp-spec-architect

# Or install as a development dependency
npm install --save-dev mcp-spec-architect

# Build the project
npm run build
```

Then configure your AI assistant to use the server. See the [Configuration](#configuration-for-ai-assistants) section for details.

## Installation

### Via npm (Recommended)

Install MCP Spec Architect as a global CLI tool or as a project dependency:

```bash
# Global installation
npm install -g mcp-spec-architect

# Project dependency
npm install --save-dev mcp-spec-architect
```

### From Source

Clone the repository and build from source:

```bash
git clone https://github.com/mcp-spec-architect/spec-architect.git
cd spec-architect
npm install
npm run build
```

### Requirements

- Node.js 18.0.0 or higher
- npm 9.0.0 or higher
- Operating System: macOS, Linux, or Windows

## Configuration for AI Assistants

Each AI assistant requires slightly different configuration to connect to the MCP server. Below are configuration examples for each supported platform.

### Claude Desktop

For Claude Desktop, edit the Claude configuration file located at `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS or `%APPDATA%\Claude\claude_desktop_config.json` on Windows:

```json
{
  "mcpServers": {
    "spec-architect": {
      "command": "node",
      "args": ["/path/to/mcp-spec-architect/build/index.js"],
      "env": {
        "ALLOWED_DIRS": "/Users/yourusername/projects",
        "MAX_FILE_SIZE_MB": "10",
        "ENABLE_CACHE": "true",
        "CACHE_TTL_SECONDS": "300"
      }
    }
  }
}
```

### Cursor

For Cursor, access the settings menu and navigate to the MCP configuration section:

```json
{
  "mcpServers": {
    "spec-architect": {
      "command": "node",
      "args": ["C:\\path\\to\\mcp-spec-architect\\build\\index.js"],
      "env": {
        "ALLOWED_DIRS": "C:\\Users\\yourusername\\projects",
        "MAX_FILE_SIZE_MB": "10",
        "ENABLE_CACHE": "true",
        "CACHE_TTL_SECONDS": "300"
      }
    }
  }
}
```

### Trae

For Trae, locate the configuration file in the Trae settings directory:

```json
{
  "mcpServers": {
    "spec-architect": {
      "command": "node",
      "args": ["/path/to/mcp-spec-architect/build/index.js"],
      "env": {
        "ALLOWED_DIRS": "/home/yourusername/projects",
        "MAX_FILE_SIZE_MB": "10",
        "ENABLE_CACHE": "true",
        "CACHE_TTL_SECONDS": "300"
      }
    }
  }
}
```

### VS Code with GitHub Copilot

For VS Code with GitHub Copilot extension, add the MCP configuration to your workspace settings (`.vscode/settings.json`):

```json
{
  "mcpServers": {
    "spec-architect": {
      "command": "node",
      "args": ["${workspaceFolder}/path/to/mcp-spec-architect/build/index.js"],
      "env": {
        "ALLOWED_DIRS": "${workspaceFolder}",
        "MAX_FILE_SIZE_MB": "10",
        "ENABLE_CACHE": "true",
        "CACHE_TTL_SECONDS": "300"
      }
    }
  }
}
```

## Available Tools

The MCP Spec Architect server exposes the following tools that AI assistants can invoke:

| Tool | Description |
|------|-------------|
| `parse_spec` | Parse a specification file and extract its structure |
| `validate_spec` | Validate a specification for correctness and best practices |
| `generate_types` | Generate type definitions in multiple programming languages |
| `scaffold_route` | Generate route handlers from specifications |
| `list_specs` | List all specification files in allowed directories |
| `get_spec_info` | Get detailed information about a specification file |
| `detect_format` | Detect the format of a specification file |
| `create_spec` | Create a new specification from a template |
| `update_spec` | Update an existing specification file |
| `lint_spec` | Lint a specification for best practices |

See the [Usage Examples](#usage-examples) section for detailed examples of each tool.

## Usage Examples

### Parsing a Specification

To parse an OpenAPI specification and get a summary of its structure:

```json
{
  "path": "./api/petstore.yaml"
}
```

The tool returns a structured summary including the API title, version, all endpoints with their methods and parameters, and schema definitions.

### Validating a Specification

To validate a specification and check for errors:

```json
{
  "path": "./api/petstore.yaml",
  "strict": true
}
```

The validation result includes an array of errors if the specification is invalid, along with warnings about potential improvements.

### Generating Types

To generate TypeScript type definitions from an OpenAPI specification:

```json
{
  "specPath": "./api/petstore.yaml",
  "targetLanguage": "typescript",
  "outputPath": "./src/types/api.ts"
}
```

The generated file contains TypeScript interfaces for all schemas defined in your specification. You can also generate types for other languages like Python, Go, Java, Rust, or C#.

### Scaffolding a Route Handler

To scaffold an Express.js route handler for a specific operation:

```json
{
  "specPath": "./api/petstore.yaml",
  "operationId": "createPet",
  "framework": "express",
  "options": {
    "addValidation": true,
    "addErrorHandling": true
  }
}
```

The generated code includes the route handler function with request validation, error handling, and placeholders for your business logic.

## Environment Variables

The MCP Spec Architect server recognizes the following environment variables for configuration:

| Variable | Default | Description |
|----------|---------|-------------|
| `ALLOWED_DIRS` | Current directory | Comma-separated list of directories the server can access |
| `MAX_FILE_SIZE_MB` | 10 | Maximum file size in megabytes |
| `ENABLE_CACHE` | true | Enable in-memory caching of parsed specifications |
| `CACHE_TTL_SECONDS` | 300 | Cache entry time-to-live in seconds |

## Development

To contribute to MCP Spec Architect, follow these steps:

1. Fork the repository and create a feature branch
2. Install dependencies: `npm install`
3. Make your changes following the [style guidelines](CONTRIBUTING.md)
4. Run tests: `npm test`
5. Run linting: `npm run lint`
6. Submit a pull request

For detailed contribution guidelines, please read our [Contributing Guide](CONTRIBUTING.md).

### Available npm Scripts

| Script | Description |
|--------|-------------|
| `npm run build` | Build the TypeScript project |
| `npm run dev` | Run the server in development mode |
| `npm test` | Run the test suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Run ESLint with auto-fix |
| `npm run format` | Format code with Prettier |
| `npm run clean` | Clean build artifacts |

## Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) for detailed information about:

- Setting up your development environment
- Coding style and guidelines
- Testing requirements
- Submitting pull requests
- Release process

Before submitting a pull request, please ensure your code passes all tests and linting checks.

## Security

For security vulnerabilities or concerns, please read our [Security Policy](SECURITY.md) for information on how to report issues responsibly.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## Support

- 📖 Documentation: [docs.spec-architect.io](https://docs.spec-architect.io)
- 🐛 Issues: [GitHub Issues](https://github.com/mcp-spec-architect/spec-architect/issues)
- 💬 Discussions: [GitHub Discussions](https://github.com/mcp-spec-architect/spec-architect/discussions)
- 📧 Email: support@spec-architect.io

---

Made with ❤️ by the MCP Spec Architect Team
