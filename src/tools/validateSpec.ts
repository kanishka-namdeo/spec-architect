import SwaggerParser from '@apidevtools/swagger-parser';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { FSHelper, parseSpecFile, detectSpecFormat } from '../utils/fsHelper';
import {
  SpecFormat,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  ToolResult
} from '../types';

/**
 * Tool for validating specification files
 */
export class ValidateSpecTool {
  private fsHelper: FSHelper;

  constructor(fsHelper: FSHelper) {
    this.fsHelper = fsHelper;
  }

  /**
   * Validate a specification file
   */
  async validateSpec(args: {
    path: string;
    strict?: boolean;
  }): Promise<ToolResult<ValidationResult>> {
    const startTime = Date.now();
    const { path: filePath, strict = false } = args;

    try {
      // Parse the spec file first
      const parseResult = await parseSpecFile(filePath, this.fsHelper);
      if (!parseResult.success || !parseResult.data) {
        return {
          success: false,
          error: parseResult.error,
          executionTimeMs: Date.now() - startTime
        };
      }

      const format = detectSpecFormat(filePath, typeof parseResult.data === 'string'
        ? parseResult.data
        : undefined);

      // Validate based on format
      let errors: ValidationError[] = [];
      let warnings: ValidationWarning[] = [];

      switch (format) {
        case SpecFormat.OPENAPI_V2:
        case SpecFormat.OPENAPI_V3:
          ({ errors, warnings } = await this.validateOpenAPI(
            filePath,
            parseResult.data as Record<string, unknown>,
            format,
            strict
          ));
          break;
        case SpecFormat.JSON_SCHEMA:
          ({ errors, warnings } = await this.validateJSONSchema(
            filePath,
            parseResult.data as Record<string, unknown>
          ));
          break;
        case SpecFormat.GRAPHQL_SDL:
          ({ errors, warnings } = await this.validateGraphQL(
            filePath,
            parseResult.data as string
          ));
          break;
        default:
          errors = [{
            path: '',
            message: `Unsupported format for validation: ${format}`,
            code: 'UNSUPPORTED_FORMAT'
          }];
      }

      return {
        success: true,
        data: {
          valid: errors.length === 0,
          errors,
          warnings,
          format
        },
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Validation failed: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Validate OpenAPI specification using Swagger Parser
   */
  private async validateOpenAPI(
    filePath: string,
    content: Record<string, unknown>,
    format: SpecFormat,
    strict: boolean
  ): Promise<{ errors: ValidationError[]; warnings: ValidationWarning[] }> {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    try {
      // Use Swagger Parser for validation
      await SwaggerParser.validate(content, {
        parse: {
          json: true,
          yaml: true
        },
        validate: {
          spec: true,
          oas: strict
        }
      });
    } catch (error) {
      const swaggerError = error as { details?: Array<{ message: string; path?: string | string[] }> };

      if (swaggerError.details) {
        for (const detail of swaggerError.details) {
          errors.push({
            path: Array.isArray(detail.path) ? detail.path.join('.') : (detail.path || ''),
            message: detail.message,
            code: 'SWAGGER_VALIDATION_ERROR'
          });
        }
      } else {
        errors.push({
          path: '',
          message: error instanceof Error ? error.message : String(error),
          code: 'VALIDATION_ERROR'
        });
      }
    }

    // Additional custom validations
    if (format === SpecFormat.OPENAPI_V3) {
      this.addOpenAPIV3Warnings(content, warnings);
    } else if (format === SpecFormat.OPENAPI_V2) {
      this.addOpenAPIV2Warnings(content, warnings);
    }

    return { errors, warnings };
  }

  /**
   * Add OpenAPI v3 specific warnings
   */
  private addOpenAPIV3Warnings(content: Record<string, unknown>, warnings: ValidationWarning[]): void {
    const paths = content.paths as Record<string, unknown> | undefined;

    if (!paths) {
      warnings.push({
        path: '/paths',
        message: 'No paths defined in specification',
        code: 'MISSING_PATHS',
        suggestion: 'Add at least one path to your API specification'
      });
      return;
    }

    for (const [path, methods] of Object.entries(paths)) {
      const methodMap = methods as Record<string, unknown>;

      for (const [method, operation] of Object.entries(methodMap)) {
        const op = operation as Record<string, unknown>;

        // Check for missing operationId
        if (!op.operationId) {
          warnings.push({
            path: `/paths/${path}/${method}`,
            message: `Missing operationId for ${method.toUpperCase()} ${path}`,
            code: 'MISSING_OPERATION_ID',
            suggestion: 'Add an operationId for better client generation and tracking'
          });
        }

        // Check for missing responses
        const responses = op.responses as Record<string, unknown> | undefined;
        if (!responses || Object.keys(responses).length === 0) {
          warnings.push({
            path: `/paths/${path}/${method}/responses`,
            message: `No responses defined for ${method.toUpperCase()} ${path}`,
            code: 'MISSING_RESPONSES',
            suggestion: 'Define at least one response, ideally including success and error cases'
          });
        }

        // Check for missing description
        if (!op.description) {
          warnings.push({
            path: `/paths/${path}/${method}`,
            message: `Missing description for ${method.toUpperCase()} ${path}`,
            code: 'MISSING_DESCRIPTION',
            suggestion: 'Add a description to help API consumers understand the endpoint'
          });
        }
      }
    }
  }

  /**
   * Add OpenAPI v2 specific warnings
   */
  private addOpenAPIV2Warnings(content: Record<string, unknown>, warnings: ValidationWarning[]): void {
    const paths = content.paths as Record<string, unknown> | undefined;

    if (!paths) {
      warnings.push({
        path: '/paths',
        message: 'No paths defined in specification',
        code: 'MISSING_PATHS',
        suggestion: 'Add at least one path to your API specification'
      });
    }

    // Check for definitions (v2) or components (v3)
    const definitions = content.definitions as Record<string, unknown> | undefined;
    if (!definitions || Object.keys(definitions).length === 0) {
      warnings.push({
        path: '/definitions',
        message: 'No data models defined',
        code: 'MISSING_MODELS',
        suggestion: 'Define reusable schemas in the definitions section'
      });
    }
  }

  /**
   * Validate JSON Schema
   */
  private async validateJSONSchema(
    filePath: string,
    content: Record<string, unknown>
  ): Promise<{ errors: ValidationError[]; warnings: ValidationWarning[] }> {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    try {
      const ajv = new Ajv({
        allErrors: true,
        strict: false,
        validateFormats: true
      });
      addFormats(ajv);

      // Create a validator function
      const validate = ajv.compile(content);

      // Test with a simple object
      const testObj: Record<string, unknown> = {};

      // Check if schema itself is valid
      if (!validate({})) {
        if (validate.errors) {
          for (const error of validate.errors) {
            errors.push({
              path: error.instancePath || '',
              message: error.message || 'Unknown error',
              code: error.keyword?.toUpperCase() || 'JSON_SCHEMA_ERROR'
            });
          }
        }
      }
    } catch (error) {
      errors.push({
        path: '',
        message: `JSON Schema validation error: ${error instanceof Error ? error.message : String(error)}`,
        code: 'JSON_SCHEMA_ERROR'
      });
    }

    // Additional checks
    const $schema = content.$schema as string;
    if ($schema && !$schema.includes('json-schema.org')) {
      warnings.push({
        path: '/$schema',
        message: 'Non-standard JSON Schema version',
        code: 'NON_STANDARD_SCHEMA',
        suggestion: 'Consider using a standard JSON Schema version like http://json-schema.org/draft-07/schema#'
      });
    }

    if (!content.title && !content.id) {
      warnings.push({
        path: '/',
        message: 'Schema missing title or identifier',
        code: 'MISSING_IDENTIFIER',
        suggestion: 'Add a title or $id to identify this schema'
      });
    }

    return { errors, warnings };
  }

  /**
   * Validate GraphQL SDL
   */
  private async validateGraphQL(
    filePath: string,
    content: string
  ): Promise<{ errors: ValidationError[]; warnings: ValidationWarning[] }> {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Basic regex-based validation for demonstration
    // In production, use graphql's built-in validation

    // Check for Query type
    if (!content.includes('type Query')) {
      warnings.push({
        path: '/schema/Query',
        message: 'No Query type defined',
        code: 'MISSING_QUERY_TYPE',
        suggestion: 'GraphQL schemas must have a Query type'
      });
    }

    // Check for proper field definitions
    const typeRegex = /type\s+(\w+)\s*\{([^}]*)\}/g;
    let match;

    while ((match = typeRegex.exec(content)) !== null) {
      const [, typeName, typeBody] = match;
      const fields = typeBody.trim().split(/\n/).filter((f) => f.trim() && !f.trim().startswith('#'));

      for (const field of fields) {
        // Check if field has a return type
        if (!field.includes(':')) {
          errors.push({
            path: `/types/${typeName}`,
            message: `Field definition missing type: "${field.trim()}"`,
            code: 'MISSING_FIELD_TYPE'
          });
        }
      }
    }

    // Check for missing descriptions
    const fieldRegex = /(?:type|field|argument)\s+(\w+)/g;
    while ((match = fieldRegex.exec(content)) !== null) {
      const typeName = match[1];
      if (!['Query', 'Mutation', 'Subscription', 'String', 'Int', 'Float', 'Boolean', 'ID', 'Upload'].includes(typeName)) {
        // Check if there's a description before this type
        const typeIndex = content.indexOf(match[0]);
        const precedingText = content.substring(Math.max(0, typeIndex - 200), typeIndex);

        if (!precedingText.includes('"""') && !precedingText.includes('#')) {
          warnings.push({
            path: `/types/${typeName}`,
            message: `Type "${typeName}" may be missing a description`,
            code: 'MISSING_DESCRIPTION',
            suggestion: 'Add a description using """ for better documentation'
          });
        }
      }
    }

    return { errors, warnings };
  }

  /**
   * Lint specification for best practices
   */
  async lintSpec(args: { path: string }): Promise<ToolResult<ValidationResult>> {
    const { path: filePath } = args;
    return this.validateSpec({ path: filePath, strict: false });
  }
}
