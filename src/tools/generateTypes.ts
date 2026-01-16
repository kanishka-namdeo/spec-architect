import { quicktype, InputData, JSONSchemaInput, Language, TargetLanguage } from 'quicktype-core';
import { compile as compileJSONSchemaToTS } from 'json-schema-to-typescript';
import { FSHelper, parseSpecFile, detectSpecFormat } from '../utils/fsHelper';
import {
  SpecFormat,
  TargetLanguage as AppTargetLanguage,
  LanguageOptions,
  ToolResult
} from '../types';

/**
 * Tool for generating code types from specifications
 */
export class GenerateTypesTool {
  private fsHelper: FSHelper;

  constructor(fsHelper: FSHelper) {
    this.fsHelper = fsHelper;
  }

  /**
   * Generate types from a specification
   */
  async generateTypes(args: {
    specPath: string;
    targetLanguage: string;
    outputPath?: string;
    options?: LanguageOptions;
  }): Promise<ToolResult<string>> {
    const startTime = Date.now();
    const { specPath, targetLanguage, outputPath, options } = args;

    try {
      // Parse the spec file
      const parseResult = await parseSpecFile(specPath, this.fsHelper);
      if (!parseResult.success || !parseResult.data) {
        return {
          success: false,
          error: parseResult.error,
          executionTimeMs: Date.now() - startTime
        };
      }

      const format = detectSpecFormat(specPath, typeof parseResult.data === 'string'
        ? parseResult.data
        : undefined);

      let generatedCode: string;

      switch (format) {
        case SpecFormat.OPENAPI_V2:
        case SpecFormat.OPENAPI_V3:
          generatedCode = await this.generateFromOpenAPI(
            specPath,
            parseResult.data as Record<string, unknown>,
            targetLanguage,
            options
          );
          break;
        case SpecFormat.JSON_SCHEMA:
          generatedCode = await this.generateFromJSONSchema(
            specPath,
            parseResult.data as Record<string, unknown>,
            options
          );
          break;
        case SpecFormat.GRAPHQL_SDL:
          generatedCode = await this.generateFromGraphQL(
            specPath,
            parseResult.data as string,
            targetLanguage
          );
          break;
        default:
          return {
            success: false,
            error: `Unsupported format for code generation: ${format}`,
            executionTimeMs: Date.now() - startTime
          };
      }

      // Write to file if output path is provided
      if (outputPath) {
        const writeResult = this.fsHelper.writeFile(outputPath, generatedCode);
        if (!writeResult.success) {
          return {
            success: false,
            error: writeResult.error,
            executionTimeMs: Date.now() - startTime
          };
        }
      }

      return {
        success: true,
        data: generatedCode,
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Code generation failed: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Generate types from OpenAPI specification
   */
  private async generateFromOpenAPI(
    specPath: string,
    content: Record<string, unknown>,
    targetLanguage: string,
    options?: LanguageOptions
  ): Promise<string> {
    const language = this.mapLanguage(targetLanguage);

    // Extract schemas from the spec
    const components = (content.components as Record<string, unknown> | undefined) ||
      (content.definitions as Record<string, unknown> | undefined);

    if (!components || Object.keys(components).length === 0) {
      return this.generateEmptyResult(targetLanguage, 'No schemas found in specification');
    }

    // Create JSON schema from OpenAPI schemas
    const jsonSchemas: Record<string, unknown> = {};

    for (const [name, schema] of Object.entries(components)) {
      jsonSchemas[name] = this.convertOpenAPIToJSONSchema(schema as Record<string, unknown>);
    }

    return this.generateFromJSONSchemas(jsonSchemas, targetLanguage, options);
  }

  /**
   * Convert OpenAPI schema to JSON Schema
   */
  private convertOpenAPIToJSONSchema(schema: Record<string, unknown>): Record<string, unknown> {
    const result: Record<string, unknown> = { ...schema };

    // Convert OpenAPI type references
    if (schema.$ref) {
      const ref = schema.$ref as string;
      const match = ref.match(/#\/components\/schemas\/(\w+)/);
      if (match) {
        result.$ref = `#/$defs/${match[1]}`;
      }
    }

    // Handle array items
    if (schema.items) {
      result.items = this.convertOpenAPIToJSONSchema(schema.items as Record<string, unknown>);
    }

    // Handle nested properties
    if (schema.properties) {
      const props: Record<string, unknown> = {};
      for (const [name, prop] of Object.entries(schema.properties as Record<string, unknown>)) {
        props[name] = this.convertOpenAPIToJSONSchema(prop as Record<string, unknown>);
      }
      result.properties = props;
    }

    // Handle oneOf, allOf, anyOf
    if (schema.oneOf) {
      result.oneOf = (schema.oneOf as Record<string, unknown>[]).map(s =>
        this.convertOpenAPIToJSONSchema(s)
      );
    }

    if (schema.allOf) {
      result.allOf = (schema.allOf as Record<string, unknown>[]).map(s =>
        this.convertOpenAPIToJSONSchema(s)
      );
    }

    if (schema.anyOf) {
      result.anyOf = (schema.anyOf as Record<string, unknown>[]).map(s =>
        this.convertOpenAPIToJSONSchema(s)
      );
    }

    return result;
  }

  /**
   * Generate types from JSON Schema
   */
  private async generateFromJSONSchema(
    specPath: string,
    content: Record<string, unknown>,
    options?: LanguageOptions
  ): Promise<string> {
    return this.generateFromJSONSchemas({ main: content }, 'typescript', options);
  }

  /**
   * Generate types from GraphQL SDL
   */
  private async generateFromGraphQL(
    specPath: string,
    content: string,
    targetLanguage: string
  ): Promise<string> {
    // For GraphQL, generate TypeScript interfaces based on the schema
    const types: string[] = [];

    // Extract type definitions
    const typeRegex = /type\s+(\w+)\s*\{([^}]+)\}/g;
    let match;

    while ((match = typeRegex.exec(content)) !== null) {
      const [, typeName, typeBody] = match;

      if (!['Query', 'Mutation', 'Subscription'].includes(typeName)) {
        const fields = typeBody.trim().split(/\n/).filter((f) => f.trim());
        const properties = fields.map((f) => {
          const [name, type] = f.trim().split(':').map((s) => s.trim());
          return { name, type: this.mapGraphQLTypeToTypeScript(type) };
        });

        types.push(`export interface ${typeName} {`);
        for (const prop of properties) {
          const optional = prop.type.endsWith('?') ? '?' : '';
          const cleanType = prop.type.replace('?', '');
          types.push(`  ${prop.name}${optional}: ${cleanType};`);
        }
        types.push('}');
        types.push('');
      }
    }

    // Extract Query type
    const queryMatch = content.match(/type\s+Query\s*\{([^}]+)\}/);
    if (queryMatch) {
      const fields = queryMatch[1].trim().split(/\n/).filter((f) => f.trim());
      types.push('export interface Query {');
      for (const field of fields) {
        const [name, type] = field.trim().split(':').map((s) => s.trim());
        types.push(`  ${name}(): ${this.mapGraphQLTypeToTypeScript(type)};`);
      }
      types.push('}');
    }

    return types.join('\n');
  }

  /**
   * Generate types from multiple JSON Schemas using quicktype
   */
  private async generateFromJSONSchemas(
    schemas: Record<string, unknown>,
    targetLanguage: string,
    options?: LanguageOptions
  ): Promise<string> {
    const language = this.mapLanguage(targetLanguage);

    try {
      const inputData = new InputData();

      for (const [name, schema] of Object.entries(schemas)) {
        const jsonSchemaInput = new JSONSchemaInput(undefined, {
          allowFileUrls: false
        });

        await jsonSchemaInput.addSource({
          name,
          schema: JSON.stringify(schema),
          uris: [`file:///${name}.json`]
        });

        inputData.addInput(jsonSchemaInput);
      }

      const { lines } = await quicktype({
        inputData,
        lang: language,
        rendererOptions: {
          'just-types': true,
          'nice-property-names': true,
          ...(options?.generateComments ? { 'comments': true } : {})
        }
      });

      return lines.join('\n');
    } catch (error) {
      // Fallback to json-schema-to-typescript for TypeScript
      if (targetLanguage === 'typescript') {
        return this.generateTypeScriptWithJSTT(schemas);
      }
      throw error;
    }
  }

  /**
   * Generate TypeScript using json-schema-to-typescript as fallback
   */
  private async generateTypeScriptWithJSTT(schemas: Record<string, unknown>): Promise<string> {
    const allTypes: string[] = [];

    for (const [name, schema] of Object.entries(schemas)) {
      try {
        const types = await compileJSONSchemaToTS(
          schema as Record<string, unknown>,
          name, {
            $refOptions: {
              resolve: { external: false }
            },
            additionalProperties: false,
            style: {
              singleQuote: true,
              printWidth: 80
            }
          }
        );
        allTypes.push(types);
      } catch {
        // Skip schemas that fail to compile
      }
    }

    return allTypes.join('\n\n');
  }

  /**
   * Map application language enum to quicktype language
   */
  private mapLanguage(language: string): Language {
    const mapping: Record<string, Language> = {
      'typescript': 'typescript',
      'python': 'python',
      'go': 'go',
      'java': 'java',
      'rust': 'rust',
      'csharp': 'csharp'
    };

    return mapping[language.toLowerCase()] || 'typescript';
  }

  /**
   * Map GraphQL type to TypeScript type
   */
  private mapGraphQLTypeToTypeScript(type: string): string {
    const mapping: Record<string, string> = {
      'String': 'string',
      'Int': 'number',
      'Float': 'number',
      'Boolean': 'boolean',
      'ID': 'string',
      'Upload': 'File',
      '[String]': 'string[]',
      '[Int]': 'number[]',
      '[Float]': 'number[]',
      '[Boolean]': 'boolean[]',
      '[ID]': 'string[]'
    };

    let tsType = mapping[type] || type;

    // Handle non-null types
    if (tsType.endsWith('!')) {
      tsType = tsType.slice(0, -1);
      tsType = mapping[tsType] || tsType;
    }

    return tsType;
  }

  /**
   * Generate empty result with message
   */
  private generateEmptyResult(targetLanguage: string, message: string): string {
    const comments: Record<string, string> = {
      'typescript': `// ${message}\n// No types generated`,
      'python': `# ${message}\n# No types generated`,
      'go': `// ${message}\n// No types generated`,
      'java': `// ${message}\n// No types generated`,
      'rust': `// ${message}\n// No types generated`,
      'csharp': `// ${message}\n// No types generated`
    };

    return comments[targetLanguage.toLowerCase()] || `// ${message}`;
  }
}
