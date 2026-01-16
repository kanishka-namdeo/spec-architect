import { FSHelper, detectSpecFormat } from '../utils/fsHelper';
import {
  SpecFileInfo,
  SpecFormat,
  ToolResult
} from '../types';

/**
 * Tool for managing specification files
 */
export class ManageSpecsTool {
  private fsHelper: FSHelper;

  constructor(fsHelper: FSHelper) {
    this.fsHelper = fsHelper;
  }

  /**
   * Get information about a spec file
   */
  async getSpecInfo(args: { path: string }): Promise<ToolResult<SpecFileInfo>> {
    const { path: filePath } = args;
    return this.fsHelper.getFileInfo(filePath);
  }

  /**
   * List all spec files in allowed directories
   */
  async listSpecs(args: {
    patterns?: string[];
  }): Promise<ToolResult<SpecFileInfo[]>> {
    const startTime = Date.now();
    const patterns = args.patterns || [
      '**/*.yaml',
      '**/*.yml',
      '**/*.json',
      '**/*.graphql',
      '**/*.gql',
      '**/*.proto'
    ];

    try {
      const findResult = this.fsHelper.findSpecFiles(patterns);
      if (!findResult.success || !findResult.data) {
        return {
          success: false,
          error: findResult.error,
          executionTimeMs: Date.now() - startTime
        };
      }

      const specs: SpecFileInfo[] = [];

      for (const filePath of findResult.data) {
        const infoResult = await this.getSpecInfo({ path: filePath });
        if (infoResult.success && infoResult.data) {
          specs.push(infoResult.data);
        }
      }

      return {
        success: true,
        data: specs,
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to list specs: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Detect the format of a spec file
   */
  async detectFormat(args: { path: string }): Promise<ToolResult<{ format: SpecFormat; suggestedExtensions: string[] }>> {
    const startTime = Date.now();
    const { path: filePath } = args;

    try {
      const readResult = this.fsHelper.readFile(filePath);
      if (!readResult.success || !readResult.data) {
        return {
          success: false,
          error: readResult.error,
          executionTimeMs: Date.now() - startTime
        };
      }

      const format = detectSpecFormat(filePath, readResult.data);

      const suggestedExtensions: Record<SpecFormat, string[]> = {
        [SpecFormat.OPENAPI_V2]: ['.yaml', '.yml', '.json'],
        [SpecFormat.OPENAPI_V3]: ['.yaml', '.yml', '.json'],
        [SpecFormat.ASYNCAPI]: ['.yaml', '.yml', '.json'],
        [SpecFormat.GRAPHQL_SDL]: ['.graphql', '.gql', '.graphqls'],
        [SpecFormat.JSON_SCHEMA]: ['.json'],
        [SpecFormat.PROTOBUF]: ['.proto'],
        [SpecFormat.UNKNOWN]: []
      };

      return {
        success: true,
        data: {
          format,
          suggestedExtensions: suggestedExtensions[format] || []
        },
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to detect format: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Create a new spec file from a template
   */
  async createSpec(args: {
    path: string;
    format: string;
    template?: string;
  }): Promise<ToolResult<boolean>> {
    const startTime = Date.now();
    const { path: filePath, format, template } = args;

    try {
      const templateContent = template || this.getDefaultTemplate(format as SpecFormat);

      const writeResult = this.fsHelper.writeFile(filePath, templateContent);
      if (!writeResult.success) {
        return {
          success: false,
          error: writeResult.error,
          executionTimeMs: Date.now() - startTime
        };
      }

      return {
        success: true,
        data: true,
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to create spec: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Update spec file with new content
   */
  async updateSpec(args: {
    path: string;
    content: string;
    append?: boolean;
  }): Promise<ToolResult<boolean>> {
    const startTime = Date.now();
    const { path: filePath, content, append = false } = args;

    try {
      if (append) {
        const readResult = this.fsHelper.readFile(filePath);
        if (!readResult.success) {
          return {
            success: false,
            error: readResult.error,
            executionTimeMs: Date.now() - startTime
          };
        }
        const writeResult = this.fsHelper.writeFile(filePath, readResult.data + '\n' + content);
        if (!writeResult.success) {
          return {
            success: false,
            error: writeResult.error,
            executionTimeMs: Date.now() - startTime
          };
        }
      } else {
        const writeResult = this.fsHelper.writeFile(filePath, content);
        if (!writeResult.success) {
          return {
            success: false,
            error: writeResult.error,
            executionTimeMs: Date.now() - startTime
          };
        }
      }

      // Invalidate cache
      this.fsHelper.invalidateCache(filePath);

      return {
        success: true,
        data: true,
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to update spec: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Delete a spec file
   */
  async deleteSpec(args: { path: string }): Promise<ToolResult<boolean>> {
    const startTime = Date.now();
    const { path: filePath } = args;

    try {
      // Invalidate cache first
      this.fsHelper.invalidateCache(filePath);

      const readResult = this.fsHelper.readFile(filePath);
      if (!readResult.success) {
        return {
          success: false,
          error: readResult.error,
          executionTimeMs: Date.now() - startTime
        };
      }

      const fs = require('fs');
      fs.unlinkSync(filePath);

      return {
        success: true,
        data: true,
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to delete spec: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Get default template for a spec format
   */
  private getDefaultTemplate(format: SpecFormat): string {
    switch (format) {
      case SpecFormat.OPENAPI_V3:
        return `openapi: 3.0.0
info:
  title: API Title
  description: API Description
  version: 1.0.0
  contact:
    name: API Support
    email: support@example.com

servers:
  - url: https://api.example.com/v1
    description: Production server

paths:
  /health:
    get:
      summary: Health check endpoint
      description: Returns the health status of the API
      operationId: getHealth
      responses:
        '200':
          description: API is healthy
          content:
            application/json:
              schema:
                type: object
                properties:
                  status:
                    type: string
                    example: healthy
                  timestamp:
                    type: string
                    format: date-time
                    example: 2024-01-01T00:00:00Z

components:
  schemas:
    Error:
      type: object
      properties:
        code:
          type: string
          description: Error code
        message:
          type: string
          description: Error message
        details:
          type: object
          description: Additional error details
`;

      case SpecFormat.OPENAPI_V2:
        return `swagger: '2.0'
info:
  title: API Title
  description: API Description
  version: 1.0.0
  contact:
    name: API Support
    email: support@example.com

host: api.example.com
basePath: /v1
schemes:
  - https

paths:
  /health:
    get:
      summary: Health check endpoint
      description: Returns the health status of the API
      operationId: getHealth
      produces:
        - application/json
      responses:
        '200':
          description: API is healthy
          schema:
            type: object
            properties:
              status:
                type: string
              timestamp:
                type: string

definitions:
  Error:
    type: object
    properties:
      code:
        type: string
      message:
        type: string
`;

      case SpecFormat.GRAPHQL_SDL:
        return `# GraphQL Schema Definition

"""
Root Query type - all queries start here
"""
type Query {
  """
  Get a single item by ID
  """
  item(id: ID!): Item

  """
  List all items with optional filtering
  """
  items(limit: Int = 10, offset: Int = 0): [Item!]!
}

"""
Root Mutation type - all mutations start here
"""
type Mutation {
  """
  Create a new item
  """
  createItem(input: CreateItemInput!): CreateItemPayload!

  """
  Update an existing item
  """
  updateItem(id: ID!, input: UpdateItemInput!): UpdateItemPayload!
}

"""
Item type representing a resource
"""
type Item {
  id: ID!
  name: String!
  description: String
  createdAt: String!
  updatedAt: String
}

"""
Input for creating an item
"""
input CreateItemInput {
  name: String!
  description: String
}

"""
Input for updating an item
"""
input UpdateItemInput {
  name: String
  description: String
}

"""
Payload returned after creating an item
"""
type CreateItemPayload {
  item: Item!
  success: Boolean!
}

"""
Payload returned after updating an item
"""
type UpdateItemPayload {
  item: Item!
  success: Boolean!
}
`;

      case SpecFormat.JSON_SCHEMA:
        return `{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "https://example.com/schema.json",
  "title": "Example Schema",
  "description": "A sample JSON schema",
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid",
      "description": "Unique identifier"
    },
    "name": {
      "type": "string",
      "minLength": 1,
      "maxLength": 100,
      "description": "Name of the resource"
    },
    "description": {
      "type": "string",
      "maxLength": 1000,
      "description": "Detailed description"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time",
      "description": "Creation timestamp"
    },
    "status": {
      "type": "string",
      "enum": ["active", "inactive", "pending"],
      "default": "pending"
    }
  },
  "required": ["id", "name", "createdAt"],
  "additionalProperties": false
}
`;

      case SpecFormat.ASYNCAPI:
        return `asyncapi: '2.0.0'
info:
  title: AsyncAPI Specification
  version: 1.0.0
  description: |
    This is an example AsyncAPI specification for an event-driven system.

servers:
  production:
    url: broker.example.com:9092
    protocol: kafka
    description: Kafka production broker

channels:
  user.created:
    subscribe:
      summary: Subscribe to user creation events
      operationId: onUserCreated
      message:
        $ref: '#/components/messages/UserCreated'

  user.updated:
    subscribe:
      summary: Subscribe to user update events
      operationId: onUserUpdated
      message:
        $ref: '#/components/messages/UserUpdated'

components:
  messages:
    UserCreated:
      payload:
        type: object
        properties:
          id:
            type: string
            format: uuid
          name:
            type: string
          email:
            type: string
            format: email
          createdAt:
            type: string
            format: date-time

    UserUpdated:
      payload:
        type: object
        properties:
          id:
            type: string
            format: uuid
          name:
            type: string
          updatedAt:
            type: string
            format: date-time
`;

      default:
        return `# Unknown specification format
# Please specify the format when using this file
`;
    }
  }

  /**
   * Validate spec path is allowed
   */
  isPathAllowed(path: string): boolean {
    return this.fsHelper.isPathAllowed(path);
  }
}
