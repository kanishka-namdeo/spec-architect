import { FSHelper, parseSpecFile, detectSpecFormat } from '../utils/fsHelper';
import {
  ParsedSpecStructure,
  SpecFormat,
  EndpointSummary,
  SchemaSummary,
  GraphQLQuerySummary,
  ToolResult
} from '../types';

/**
 * Tool for parsing specification files and extracting their structure
 */
export class ParseSpecTool {
  private fsHelper: FSHelper;

  constructor(fsHelper: FSHelper) {
    this.fsHelper = fsHelper;
  }

  /**
   * Parse a spec file and extract its structure
   */
  async parseSpec(args: { path: string }): Promise<ToolResult<ParsedSpecStructure>> {
    const startTime = Date.now();
    const { path: filePath } = args;

    try {
      // Parse the spec file
      const parseResult = await parseSpecFile(filePath, this.fsHelper);
      if (!parseResult.success || !parseResult.data) {
        return {
          success: false,
          error: parseResult.error,
          executionTimeMs: Date.now() - startTime
        };
      }

      const content = parseResult.data;
      const format = detectSpecFormat(filePath, typeof content === 'string' ? content : undefined);

      // Parse based on format
      let structure: ParsedSpecStructure;

      switch (format) {
        case SpecFormat.OPENAPI_V2:
        case SpecFormat.OPENAPI_V3:
          structure = await this.parseOpenAPI(filePath, content as Record<string, unknown>, format);
          break;
        case SpecFormat.GRAPHQL_SDL:
          structure = await this.parseGraphQL(filePath, content as string);
          break;
        case SpecFormat.JSON_SCHEMA:
          structure = await this.parseJSONSchema(filePath, content as Record<string, unknown>);
          break;
        case SpecFormat.ASYNCAPI:
          structure = await this.parseAsyncAPI(filePath, content as Record<string, unknown>);
          break;
        default:
          return {
            success: false,
            error: `Unsupported or unknown spec format: ${format}`,
            executionTimeMs: Date.now() - startTime
          };
      }

      return {
        success: true,
        data: structure,
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to parse spec: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Parse OpenAPI/Swagger specification
   */
  private async parseOpenAPI(
    filePath: string,
    content: Record<string, unknown>,
    format: SpecFormat
  ): Promise<ParsedSpecStructure> {
    const info = content.info as Record<string, unknown> | undefined;
    const paths = content.paths as Record<string, unknown> | undefined;
    const components = format === SpecFormat.OPENAPI_V3
      ? (content.components as Record<string, unknown> | undefined)
      : (content.definitions as Record<string, unknown> | undefined);

    const endpoints: EndpointSummary[] = [];
    const schemas: SchemaSummary[] = [];

    // Extract endpoints from paths
    if (paths) {
      for (const [path, methods] of Object.entries(paths)) {
        const methodMap = methods as Record<string, unknown>;
        for (const [method, operation] of Object.entries(methodMap)) {
          const op = operation as Record<string, unknown>;
          const operationId = op.operationId as string | undefined;
          const summary = op.summary as string | undefined;
          const description = op.description as string | undefined;
          const deprecated = op.deprecated as boolean | undefined;
          const tags = op.tags as string[] | undefined;

          const parameters = this.extractParameters(op.parameters as unknown[]);
          const requestBody = this.extractRequestBody(op.requestBody, format);
          const responses = this.extractResponses(op.responses as Record<string, unknown>);

          endpoints.push({
            path,
            methods: [method.toUpperCase()],
            operationId,
            summary,
            description,
            tags,
            deprecated,
            parameters,
            requestBody,
            responses
          });
        }
      }
    }

    // Extract schemas from components
    if (components) {
      for (const [name, schema] of Object.entries(components)) {
        const schemaObj = schema as Record<string, unknown>;
        schemas.push(this.extractSchemaSummary(name, schemaObj));
      }
    }

    return {
      format,
      info: {
        title: (info?.title as string) || 'Untitled',
        version: (info?.version as string) || '1.0.0',
        description: info?.description as string
      },
      endpoints,
      schemas
    };
  }

  /**
   * Extract parameters from operation
   */
  private extractParameters(params: unknown[] | undefined): EndpointSummary['parameters'] {
    if (!params) return undefined;

    return params.map((param) => {
      const p = param as Record<string, unknown>;
      return {
        name: p.name as string,
        in: p.in as string,
        required: p.required as boolean || false,
        deprecated: p.deprecated as boolean,
        schema: p.schema ? this.extractSchemaSummary('inline', p.schema as Record<string, unknown>) : undefined
      };
    });
  }

  /**
   * Extract request body from operation
   */
  private extractRequestBody(
    requestBody: unknown,
    format: SpecFormat
  ): EndpointSummary['requestBody'] | undefined {
    if (!requestBody) return undefined;

    const rb = requestBody as Record<string, unknown>;
    const content = rb.content as Record<string, unknown> | undefined;
    const contentTypes = content ? Object.keys(content) : [];
    const contentObj = contentTypes.length > 0 ? (content[contentTypes[0]] as Record<string, unknown>) : undefined;

    return {
      required: rb.required as boolean || false,
      contentTypes,
      schema: contentObj?.schema
        ? this.extractSchemaSummary('body', contentObj.schema as Record<string, unknown>)
        : undefined
    };
  }

  /**
   * Extract responses from operation
   */
  private extractResponses(responses: Record<string, unknown> | undefined): EndpointSummary['responses'] {
    if (!responses) return undefined;

    const result: EndpointSummary['responses'] = [];

    for (const [statusCode, response] of Object.entries(responses)) {
      const resp = response as Record<string, unknown>;
      const description = resp.description as string;
      const content = resp.content as Record<string, unknown> | undefined;
      const contentObj = content ? (content['application/json'] as Record<string, unknown> | undefined) : undefined;

      result.push({
        statusCode,
        description,
        schema: contentObj?.schema
          ? this.extractSchemaSummary('response', contentObj.schema as Record<string, unknown>)
          : undefined
      });
    }

    return result;
  }

  /**
   * Extract schema summary from schema object
   */
  private extractSchemaSummary(name: string, schema: Record<string, unknown>): SchemaSummary {
    const summary: SchemaSummary = {
      name,
      type: schema.type as string | undefined,
      format: schema.format as string | undefined,
      description: schema.description as string | undefined,
      deprecated: schema.deprecated as boolean
    };

    // Handle enum
    if (schema.enum) {
      summary.enum = schema.enum.map((v) => String(v));
    }

    // Handle required fields
    if (schema.required && Array.isArray(schema.required)) {
      summary.required = schema.required.map((v) => String(v));
    }

    // Handle object properties
    if (schema.properties && typeof schema.properties === 'object') {
      summary.properties = Object.entries(schema.properties as Record<string, unknown>).map(([propName, propSchema]) =>
        this.extractSchemaSummary(propName, propSchema as Record<string, unknown>)
      );
    }

    // Handle array items
    if (schema.items && typeof schema.items === 'object') {
      summary.items = this.extractSchemaSummary('items', schema.items as Record<string, unknown>);
    }

    // Handle oneOf, allOf, anyOf
    if (schema.oneOf && Array.isArray(schema.oneOf)) {
      summary.oneOf = schema.oneOf.map((s, i) =>
        this.extractSchemaSummary(`oneOf_${i}`, s as Record<string, unknown>)
      );
    }

    if (schema.allOf && Array.isArray(schema.allOf)) {
      summary.allOf = schema.allOf.map((s, i) =>
        this.extractSchemaSummary(`allOf_${i}`, s as Record<string, unknown>)
      );
    }

    if (schema.anyOf && Array.isArray(schema.anyOf)) {
      summary.anyOf = schema.anyOf.map((s, i) =>
        this.extractSchemaSummary(`anyOf_${i}`, s as Record<string, unknown>)
      );
    }

    return summary;
  }

  /**
   * Parse GraphQL SDL
   */
  private async parseGraphQL(filePath: string, content: string): Promise<ParsedSpecStructure> {
    // For GraphQL, we'll do a simple extraction of queries and mutations
    const queries: GraphQLQuerySummary[] = [];
    const mutations: GraphQLQuerySummary[] = [];
    const subscriptions: GraphQLQuerySummary[] = [];
    const schemas: SchemaSummary[] = [];

    // Simple regex-based parsing for demonstration
    // In production, use graphql-tag or graphql/language parser
    const queryRegex = /(?:type\s+)?(Query|Mutation|Subscription)\s*\{([^}]+)\}/g;
    const typeRegex = /type\s+(\w+)\s*\{([^}]+)\}/g;

    let match;

    // Extract Query/Mutation/Subscription definitions
    while ((match = queryRegex.exec(content)) !== null) {
      const type = match[1];
      const body = match[2];
      const fields = body.trim().split(/\s+/).filter((f) => f && !f.startsWith('#'));

      for (const field of fields) {
        const fieldMatch = field.match(/^(\w+)(?:\(([^)]*)\))?(?::\s*(\w+))?/);
        if (fieldMatch) {
          const [, name, args, returnType] = fieldMatch;
          const argsList = args
            ? args.split(',').map((a) => {
                const [argName, argType] = a.split(':').map((s) => s.trim());
                return {
                  name: argName,
                  type: argType,
                  required: argType.includes('!') && !argType.includes('[ '),
                  description: undefined
                };
              })
            : [];

          const entry: GraphQLQuerySummary = {
            name,
            type: returnType || 'unknown',
            arguments: argsList
          };

          switch (type.toLowerCase()) {
            case 'query':
              queries.push(entry);
              break;
            case 'mutation':
              mutations.push(entry);
              break;
            case 'subscription':
              subscriptions.push(entry);
              break;
          }
        }
      }
    }

    // Extract type definitions for schemas
    while ((match = typeRegex.exec(content)) !== null) {
      const [, typeName, typeBody] = match;
      if (!['Query', 'Mutation', 'Subscription'].includes(typeName)) {
        const fields = typeBody.trim().split(/\s+/).filter((f) => f && !f.startsWith('#'));
        const properties = fields.map((f) => {
          const [name, type] = f.split(':').map((s) => s.trim());
          return {
            name,
            type: type || 'unknown'
          };
        });

        schemas.push({
          name: typeName,
          type: 'object',
          properties: properties.map((p) => ({
            name: p.name,
            type: p.type
          }))
        });
      }
    }

    return {
      format: SpecFormat.GRAPHQL_SDL,
      info: {
        title: 'GraphQL Schema',
        version: '1.0.0',
        description: undefined
      },
      queries,
      mutations,
      subscriptions,
      schemas
    };
  }

  /**
   * Parse JSON Schema
   */
  private async parseJSONSchema(
    filePath: string,
    content: Record<string, unknown>
  ): Promise<ParsedSpecStructure> {
    const title = content.title as string || 'JSON Schema';
    const description = content.description as string;
    const schemas: SchemaSummary[] = [];

    // Extract definitions/schemas
    const definitions = content.definitions as Record<string, unknown> | undefined;
    const $defs = content.$defs as Record<string, unknown> | undefined;
    const components = definitions || $defs;

    if (components) {
      for (const [name, schema] of Object.entries(components)) {
        schemas.push(this.extractSchemaSummary(name, schema as Record<string, unknown>));
      }
    }

    return {
      format: SpecFormat.JSON_SCHEMA,
      info: {
        title,
        version: content.$schema as string || 'http://json-schema.org/draft-07/schema#',
        description
      },
      schemas
    };
  }

  /**
   * Parse AsyncAPI specification
   */
  private async parseAsyncAPI(
    filePath: string,
    content: Record<string, unknown>
  ): Promise<ParsedSpecStructure> {
    const info = content.info as Record<string, unknown> | undefined;
    const channels = content.channels as Record<string, unknown> | undefined;
    const components = content.components as Record<string, unknown> | undefined;

    const endpoints: EndpointSummary[] = [];
    const schemas: SchemaSummary[] = [];

    // Extract channels as endpoints
    if (channels) {
      for (const [channelPath, channelDef] of Object.entries(channels)) {
        const def = channelDef as Record<string, unknown>;
        const publish = def.publish as Record<string, unknown> | undefined;
        const subscribe = def.subscribe as Record<string, unknown> | undefined;

        if (publish) {
          endpoints.push({
            path: channelPath,
            methods: ['publish'],
            operationId: publish.operationId as string | undefined,
            summary: publish.summary as string | undefined,
            description: publish.description as string | undefined
          });
        }

        if (subscribe) {
          endpoints.push({
            path: channelPath,
            methods: ['subscribe'],
            operationId: subscribe.operationId as string | undefined,
            summary: subscribe.summary as string | undefined,
            description: subscribe.description as string | undefined
          });
        }
      }
    }

    // Extract schemas from components
    if (components) {
      const schemasObj = components.schemas as Record<string, unknown> | undefined;
      if (schemasObj) {
        for (const [name, schema] of Object.entries(schemasObj)) {
          schemas.push(this.extractSchemaSummary(name, schema as Record<string, unknown>));
        }
      }
    }

    return {
      format: SpecFormat.ASYNCAPI,
      info: {
        title: (info?.title as string) || 'AsyncAPI Specification',
        version: (info?.version as string) || '2.0.0',
        description: info?.description as string
      },
      endpoints,
      schemas
    };
  }
}
