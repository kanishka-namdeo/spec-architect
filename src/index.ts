/**
 * MCP Spec Architect - Model Context Protocol Server for Spec-Driven Development
 *
 * This server provides AI coding assistants with tools for parsing, validating,
 * generating code, and scaffolding routes from API specifications.
 */

import {
  Server,
  StdioServerTransport,
  Tool,
  CallToolResult,
} from '@modelcontextprotocol/sdk';
import { FSHelper } from './utils/fsHelper';
import { ParseSpecTool } from './tools/parseSpec';
import { ValidateSpecTool } from './tools/validateSpec';
import { GenerateTypesTool } from './tools/generateTypes';
import { ScaffoldRouteTool } from './tools/scaffoldRoute';
import { ManageSpecsTool } from './tools/manageSpecs';
import { ServerConfig } from './types';

// Load environment variables
const ALLOWED_DIRS = (process.env.ALLOWED_DIRS || process.cwd())
  .split(',')
  .map(dir => dir.trim())
  .filter(Boolean);

const MAX_FILE_SIZE_MB = parseInt(process.env.MAX_FILE_SIZE_MB || '10', 10);
const ENABLE_CACHE = process.env.ENABLE_CACHE !== 'false';
const CACHE_TTL_SECONDS = parseInt(process.env.CACHE_TTL_SECONDS || '300', 10);

// Initialize configuration
const config: ServerConfig = {
  allowedDirs: ALLOWED_DIRS,
  maxFileSizeMB: MAX_FILE_SIZE_MB,
  enableCache: ENABLE_CACHE,
  cacheTTLSeconds: CACHE_TTL_SECONDS,
};

// Initialize utilities and tools
const fsHelper = new FSHelper(config);
const parseSpecTool = new ParseSpecTool(fsHelper);
const validateSpecTool = new ValidateSpecTool(fsHelper);
const generateTypesTool = new GenerateTypesTool(fsHelper);
const scaffoldRouteTool = new ScaffoldRouteTool(fsHelper);
const manageSpecsTool = new ManageSpecsTool(fsHelper);

// Create MCP Server instance
const server = new Server(
  {
    name: 'spec-architect',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define available tools
const tools: Tool[] = [
  // Parse Spec Tool
  {
    name: 'parse_spec',
    description: 'Parse a specification file (OpenAPI, GraphQL SDL, JSON Schema, AsyncAPI) and extract its structure including endpoints, schemas, and operations. This tool provides a token-efficient summary of the API specification.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the specification file (absolute or relative to current directory)',
        },
      },
      required: ['path'],
    },
  },

  // Validate Spec Tool
  {
    name: 'validate_spec',
    description: 'Validate a specification file for correctness and best practices. Returns validation errors and warnings. Use strict mode to enforce additional best practices.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the specification file',
        },
        strict: {
          type: 'boolean',
          description: 'Enable strict validation mode with additional best practice checks (default: false)',
        },
      },
      required: ['path'],
    },
  },

  // Generate Types Tool
  {
    name: 'generate_types',
    description: 'Generate type definitions from a specification file. Supports TypeScript, Python, Go, Java, Rust, and C#. Can output to a file or return as text.',
    inputSchema: {
      type: 'object',
      properties: {
        specPath: {
          type: 'string',
          description: 'Path to the specification file',
        },
        targetLanguage: {
          type: 'string',
          enum: ['typescript', 'python', 'go', 'java', 'rust', 'csharp'],
          description: 'Target programming language for code generation',
        },
        outputPath: {
          type: 'string',
          description: 'Optional path to write the generated code (if not provided, returns code as text)',
        },
        options: {
          type: 'object',
          description: 'Additional code generation options',
          properties: {
            namespace: {
              type: 'string',
              description: 'Namespace/package name for generated code',
            },
            package: {
              type: 'string',
              description: 'Package name (for Go/Java)',
            },
            generateComments: {
              type: 'boolean',
              description: 'Generate JSDoc/Python docstring comments (default: false)',
            },
          },
        },
      },
      required: ['specPath', 'targetLanguage'],
    },
  },

  // Scaffold Route Tool
  {
    name: 'scaffold_route',
    description: 'Scaffold a route handler/controller for a specific operation defined in the specification. Supports Express.js, FastAPI, NestJS, Spring Boot, and Gin frameworks.',
    inputSchema: {
      type: 'object',
      properties: {
        specPath: {
          type: 'string',
          description: 'Path to the specification file',
        },
        operationId: {
          type: 'string',
          description: 'The operationId from the OpenAPI specification to scaffold',
        },
        framework: {
          type: 'string',
          enum: ['express', 'fastapi', 'nestjs', 'spring_boot', 'gin'],
          description: 'Target framework for the scaffolded code',
        },
        options: {
          type: 'object',
          description: 'Scaffolding options',
          properties: {
            addValidation: {
              type: 'boolean',
              description: 'Add validation code (default: true)',
            },
            addErrorHandling: {
              type: 'boolean',
              description: 'Add error handling code (default: true)',
            },
            addLogging: {
              type: 'boolean',
              description: 'Add logging code (default: false)',
            },
            outputDir: {
              type: 'string',
              description: 'Output directory for the scaffolded file',
            },
          },
        },
      },
      required: ['specPath', 'operationId', 'framework'],
    },
  },

  // List Specs Tool
  {
    name: 'list_specs',
    description: 'List all specification files found in allowed directories. Searches for OpenAPI, GraphQL, JSON Schema, AsyncAPI, and Protobuf files.',
    inputSchema: {
      type: 'object',
      properties: {
        patterns: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional custom glob patterns (defaults to common spec file patterns)',
        },
      },
    },
  },

  // Get Spec Info Tool
  {
    name: 'get_spec_info',
    description: 'Get detailed information about a specific specification file including format, size, and metadata.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the specification file',
        },
      },
      required: ['path'],
    },
  },

  // Detect Format Tool
  {
    name: 'detect_format',
    description: 'Detect the format of a specification file. Useful when the file extension is ambiguous or missing.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the specification file',
        },
      },
      required: ['path'],
    },
  },

  // Create Spec Tool
  {
    name: 'create_spec',
    description: 'Create a new specification file from a template. Supports OpenAPI 2.0, OpenAPI 3.0, GraphQL SDL, JSON Schema, and AsyncAPI formats.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path for the new specification file',
        },
        format: {
          type: 'string',
          enum: ['openapi_v2', 'openapi_v3', 'graphql_sdl', 'json_schema', 'asyncapi'],
          description: 'Specification format',
        },
        template: {
          type: 'string',
          description: 'Optional custom template (if not provided, uses a sensible default)',
        },
      },
      required: ['path', 'format'],
    },
  },

  // Update Spec Tool
  {
    name: 'update_spec',
    description: 'Update a specification file with new content. Can either replace the entire file or append to it.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the specification file',
        },
        content: {
          type: 'string',
          description: 'New content to write',
        },
        append: {
          type: 'boolean',
          description: 'If true, appends to existing content instead of replacing (default: false)',
        },
      },
      required: ['path', 'content'],
    },
  },

  // Lint Spec Tool
  {
    name: 'lint_spec',
    description: 'Lint a specification file for best practices and common issues. Similar to validate_spec but focuses on style and conventions rather than strict correctness.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the specification file',
        },
      },
      required: ['path'],
    },
  },
];

// Register tools with the server
server.setRequestHandler('listTools', async () => {
  return { tools };
});

// Handle tool calls
server.setRequestHandler('callTool', async (request): Promise<CallToolResult> => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'parse_spec': {
        const result = await parseSpecTool.parseSpec(args as { path: string });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'validate_spec': {
        const result = await validateSpecTool.validateSpec(args as { path: string; strict?: boolean });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'generate_types': {
        const result = await generateTypesTool.generateTypes(args as {
          specPath: string;
          targetLanguage: string;
          outputPath?: string;
          options?: Record<string, unknown>;
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'scaffold_route': {
        const result = await scaffoldRouteTool.scaffoldRoute(args as {
          specPath: string;
          operationId: string;
          framework: string;
          options?: Record<string, unknown>;
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'list_specs': {
        const result = await manageSpecsTool.listSpecs(args as { patterns?: string[] });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'get_spec_info': {
        const result = await manageSpecsTool.getSpecInfo(args as { path: string });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'detect_format': {
        const result = await manageSpecsTool.detectFormat(args as { path: string });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'create_spec': {
        const result = await manageSpecsTool.createSpec(args as {
          path: string;
          format: string;
          template?: string;
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'update_spec': {
        const result = await manageSpecsTool.updateSpec(args as {
          path: string;
          content: string;
          append?: boolean;
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'lint_spec': {
        const result = await validateSpecTool.lintSpec(args as { path: string });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      default:
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: false,
                error: `Unknown tool: ${name}`,
              }, null, 2),
            },
          ],
        };
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            success: false,
            error: `Tool execution failed: ${error instanceof Error ? error.message : String(error)}`,
          }, null, 2),
        },
      ],
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();

  console.error('MCP Spec Architect starting...');
  console.error(`Allowed directories: ${ALLOWED_DIRS.join(', ')}`);

  await server.connect(transport);

  console.error('MCP Spec Architect is ready');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.error('Shutting down MCP Spec Architect...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.error('Shutting down MCP Spec Architect...');
  process.exit(0);
});

// Export tools for testing
export {
  parseSpecTool,
  validateSpecTool,
  generateTypesTool,
  scaffoldRouteTool,
  manageSpecsTool,
  config,
};

main().catch((error) => {
  console.error('Failed to start MCP Spec Architect:', error);
  process.exit(1);
});
