import { FSHelper, parseSpecFile } from '../utils/fsHelper';
import {
  Framework,
  FrameworkOptions,
  ToolResult
} from '../types';

/**
 * Tool for scaffolding route handlers from specifications
 */
export class ScaffoldRouteTool {
  private fsHelper: FSHelper;

  constructor(fsHelper: FSHelper) {
    this.fsHelper = fsHelper;
  }

  /**
   * Scaffold a route handler for a specific operation
   */
  async scaffoldRoute(args: {
    specPath: string;
    operationId: string;
    framework: string;
    options?: FrameworkOptions;
  }): Promise<ToolResult<string>> {
    const startTime = Date.now();
    const { specPath, operationId, framework, options } = args;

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

      const content = parseResult.data as Record<string, unknown>;
      const paths = content.paths as Record<string, unknown> | undefined;

      if (!paths) {
        return {
          success: false,
          error: 'No paths defined in specification',
          executionTimeMs: Date.now() - startTime
        };
      }

      // Find the operation by operationId
      let operation: {
        path: string;
        method: string;
        details: Record<string, unknown>;
      } | null = null;

      for (const [path, methods] of Object.entries(paths)) {
        const methodMap = methods as Record<string, unknown>;
        for (const [method, op] of Object.entries(methodMap)) {
          const opDetails = op as Record<string, unknown>;
          if (opDetails.operationId === operationId) {
            operation = {
              path,
              method: method.toUpperCase(),
              details: opDetails
            };
            break;
          }
        }
        if (operation) break;
      }

      if (!operation) {
        return {
          success: false,
          error: `Operation with ID "${operationId}" not found in specification`,
          executionTimeMs: Date.now() - startTime
        };
      }

      // Generate scaffold based on framework
      let scaffold: string;
      switch (framework.toLowerCase()) {
        case 'express':
          scaffold = this.generateExpressRoute(operation, options);
          break;
        case 'fastapi':
          scaffold = this.generateFastAPIRoute(operation, options);
          break;
        case 'nestjs':
          scaffold = this.generateNestJSRoute(operation, options);
          break;
        case 'spring':
        case 'spring_boot':
          scaffold = this.generateSpringBootRoute(operation, options);
          break;
        case 'gin':
          scaffold = this.generateGinRoute(operation, options);
          break;
        default:
          return {
            success: false,
            error: `Unsupported framework: ${framework}`,
            executionTimeMs: Date.now() - startTime
          };
      }

      return {
        success: true,
        data: scaffold,
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Scaffolding failed: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Generate Express route handler
   */
  private generateExpressRoute(
    operation: { path: string; method: string; details: Record<string, unknown> },
    options?: FrameworkOptions
  ): string {
    const { path, method, details } = operation;
    const summary = (details.summary as string) || operationId;
    const description = (details.description as string) || '';
    const operationId = (details.operationId as string) || 'handler';

    const controllerName = operationId.charAt(0).toUpperCase() + operationId.slice(1);
    const handlerName = method.toLowerCase() + path.replace(/\//g, '_').replace(/\{|\}/g, '');

    let code = `/**\n`;
    code += ` * ${summary}\n`;
    if (description) {
      code += ` * ${description}\n`;
    }
    code += ` * Route: ${method} ${path}\n`;
    code += ` */\n`;

    if (options?.addValidation !== false) {
      code += `import { Request, Response, NextFunction } from 'express';\n`;
      code += `import { z } from 'zod';\n\n`;
    }

    // Generate request schema validation
    const requestBody = details.requestBody as Record<string, unknown> | undefined;
    if (requestBody && options?.addValidation !== false) {
      const content = requestBody.content as Record<string, unknown> | undefined;
      const jsonContent = content?.['application/json'] as Record<string, unknown> | undefined;
      if (jsonContent?.schema) {
        code += `// Request validation schema\n`;
        code += `export const ${operationId}Schema = z.object({\n`;
        code += `  // TODO: Define schema based on OpenAPI specification\n`;
        code += `});\n\n`;
      }
    }

    // Generate parameters validation
    const parameters = details.parameters as unknown[] | undefined;
    if (parameters && parameters.length > 0 && options?.addValidation !== false) {
      code += `// URL parameter validation schemas\n`;
      for (const param of parameters) {
        const p = param as Record<string, unknown>;
        const paramName = p.name as string;
        const paramIn = p.in as string;
        code += `export const ${paramName}Schema = z.${paramIn === 'query' ? 'string' : 'string()'};\n`;
      }
      code += `\n`;
    }

    code += `export async function ${handlerName}(\n`;
    code += `  req: Request,\n`;
    code += `  res: Response,\n`;
    code += `  next: NextFunction\n`;
    code += `): Promise<void> {\n`;

    if (options?.addErrorHandling !== false) {
      code += `  try {\n`;
    }

    code += `    // TODO: Implement ${summary}\n`;
    code += `    // Extract request data:\n`;
    code += `    //   req.body - request body\n`;
    code += `    //   req.params - path parameters\n`;
    code += `    //   req.query - query parameters\n\n`;

    // Extract parameter names for reference
    if (parameters) {
      for (const param of parameters) {
        const p = param as Record<string, unknown>;
        code += `    // const ${p.name} = req.${p.in}.${p.name};\n`;
      }
      code += `\n`;
    }

    // Generate response schema reference
    const responses = details.responses as Record<string, unknown> | undefined;
    if (responses) {
      const successResponse = responses['200'] || responses['201'];
      if (successResponse) {
        code += `    // Response schema reference: ${JSON.stringify(successResponse)}\n\n`;
      }
    }

    code += `    // Return success response\n`;
    code += `    res.status(200).json({\n`;
    code += `      success: true,\n`;
    code += `      data: {\n`;
    code += `        // TODO: Return response data\n`;
    code += `      }\n`;
    code += `    });\n`;

    if (options?.addErrorHandling !== false) {
      code += `  } catch (error) {\n`;
      code += `    console.error('${operationId} error:', error);\n`;
      code += `    next(error);\n`;
      code += `  }\n`;
    }

    code += `}\n`;

    return code;
  }

  /**
   * Generate FastAPI route handler
   */
  private generateFastAPIRoute(
    operation: { path: string; method: string; details: Record<string, unknown> },
    options?: FrameworkOptions
  ): string {
    const { path, method, details } = operation;
    const summary = (details.summary as string) || operationId;
    const description = (details.description as string) || '';
    const operationId = (details.operationId as string) || 'handler';

    let code = `"""${summary}"""`;

    if (description) {
      code += `\n${description}`;
    }
    code += `\n`;

    code += `from typing import Optional\n`;
    code += `from fastapi import APIRouter, Depends, HTTPException, status\n`;
    code += `from pydantic import BaseModel, Field\n\n`;

    // Generate request body model
    const requestBody = details.requestBody as Record<string, unknown> | undefined;
    if (requestBody) {
      code += `# Request body model\n`;
      code += `class ${operationId.replace(/_([a-z])/g, (_, c) => c.toUpperCase())}Request(BaseModel):\n`;
      code += `    """Request body for ${summary}"""\n`;
      code += `    # TODO: Define fields based on OpenAPI specification\n`;
      code += `    pass\n\n`;
    }

    // Generate parameters
    const parameters = details.parameters as unknown[] | undefined;
    if (parameters && parameters.length > 0) {
      code += `# Path and query parameters\n`;
      for (const param of parameters) {
        const p = param as Record<string, unknown>;
        const paramName = p.name as string;
        const paramIn = p.in as string;
        const paramType = p.schema as Record<string, unknown> | undefined;
        const type = paramType?.type as string || 'str';
        const pythonType = this.mapToPythonType(type);
        const required = p.required as boolean;

        code += `${paramName}: ${required ? pythonType : 'Optional[' + pythonType + ']'} = Field(\n`;
        code += `    ...,\n`;
        code += `    description="${paramName} parameter for ${paramIn}",\n`;
        if (paramIn === 'path') {
          code += `    alias="${paramName}"\n`;
        }
        code += `)\n`;
      }
      code += `\n`;
    }

    // Generate response model
    const responses = details.responses as Record<string, unknown> | undefined;
    if (responses) {
      const successResponse = responses['200'] || responses['201'];
      if (successResponse) {
        code += `# Response model\n`;
        code += `class ${operationId.replace(/_([a-z])/g, (_, c) => c.toUpperCase())}Response(BaseModel):\n`;
        code += `    """Response model for ${summary}"""\n`;
        code += `    success: bool = True\n`;
        code += `    data: dict = {}\n\n`;
      }
    }

    // Generate route decorator and handler
    const pathParamReplaced = path.replace(/\{([^}]+)\}/g, '$1: str');
    const methodDecorators: Record<string, string> = {
      GET: '@router.get',
      POST: '@router.post',
      PUT: '@router.put',
      PATCH: '@router.patch',
      DELETE: '@router.delete'
    };

    code += `${methodDecorators[method] || '@router.get'}("${pathParamReplaced}")\n`;
    code += `async def ${operationId}(\n`;

    // Build parameter list
    const paramList: string[] = [];
    if (parameters) {
      for (const param of parameters) {
        const p = param as Record<string, unknown>;
        paramList.push(p.name as string);
      }
    }
    if (requestBody) {
      paramList.push(`request_body: ${operationId.replace(/_([a-z])/g, (_, c) => c.toUpperCase())}Request`);
    }

    code += `    ${paramList.join(',\n    ')}\n`;
    code += `) -> ${operationId.replace(/_([a-z])/g, (_, c) => c.toUpperCase())}Response:\n`;

    code += `    """${summary}"""\n\n`;
    code += `    # TODO: Implement ${summary}\n\n`;
    code += `    return ${operationId.replace(/_([a-z])/g, (_, c) => c.toUpperCase())}Response(\n`;
    code += `        success=True,\n`;
    code += `        data={\n`;
    code += `            # TODO: Return response data\n`;
    code += `        }\n`;
    code += `    )\n`;

    return code;
  }

  /**
   * Generate NestJS controller
   */
  private generateNestJSRoute(
    operation: { path: string; method: string; details: Record<string, unknown> },
    options?: FrameworkOptions
  ): string {
    const { path, method, details } = operation;
    const summary = (details.summary as string) || operationId;
    const description = (details.description as string) || '';
    const operationId = (details.operationId as string) || 'handler';

    let code = `/**\n`;
    code += ` * ${summary}\n`;
    if (description) {
      code += ` * ${description}\n`;
    }
    code += ` */\n`;

    code += `import {\n`;
    code += `  Controller,\n`;
    code += `  Get,\n`;
    code += `  Post,\n`;
    code += `  Put,\n`;
    code += `  Patch,\n`;
    code += `  Delete,\n`;
    code += `  Body,\n`;
    code += `  Param,\n`;
    code += `  Query,\n`;
    code += `  HttpCode,\n`;
    code += `  HttpStatus,\n`;
    code += `  NotFoundException,\n`;
    code += `  BadRequestException,\n`;
    code += `} from '@nestjs/common';\n`;
    code += `import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';\n\n`;

    // Generate DTO class
    code += `// DTO classes\n`;
    code += `export class ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}Dto {\n`;
    code += `  /** TODO: Define properties based on OpenAPI specification */\n`;
    code += `}\n\n`;

    code += `export class ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}ResponseDto {\n`;
    code += `  success: boolean;\n`;
    code += `  data: Record<string, unknown>;\n`;
    code += `}\n\n`;

    // Generate controller
    code += `@ApiTags('${this.extractTag(path)}')\n`;
    code += `@Controller('${this.extractControllerPath(path)}')\n`;
    code += `export class ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}Controller {\n\n`;

    const methodDecorators: Record<string, string> = {
      GET: 'Get',
      POST: 'Post',
      PUT: 'Put',
      PATCH: 'Patch',
      DELETE: 'Delete'
    };

    code += `  @${methodDecorators[method] || 'Get'}('${this.extractActionPath(path)}')\n`;
    code += `  @ApiOperation({ summary: '${summary}' })\n`;
    code += `  @ApiResponse({ status: 200, type: ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}ResponseDto })\n`;

    // Add parameter decorators
    const parameters = details.parameters as unknown[] | undefined;
    if (parameters) {
      for (const param of parameters) {
        const p = param as Record<string, unknown>;
        if (p.in === 'path') {
          code += `  @ApiParam({ name: '${p.name}', required: true })\n`;
        } else if (p.in === 'query') {
          code += `  @ApiQuery({ name: '${p.name}', required: ${p.required} })\n`;
        }
      }
    }

    code += `  async ${operationId}(\n`;

    const paramList: string[] = [];
    if (parameters) {
      for (const param of parameters) {
        const p = param as Record<string, unknown>;
        if (p.in === 'path') {
          paramList.push(`@Param('${p.name}') ${p.name}: string`);
        } else if (p.in === 'query') {
          paramList.push(`@Query('${p.name}') ${p.name}?: string`);
        }
      }
    }
    if (details.requestBody) {
      paramList.push(`@Body() dto: ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}Dto`);
    }

    code += `    ${paramList.join(',\n    ')}\n`;
    code += `  ): Promise<${operationId.charAt(0).toUpperCase() + operationId.slice(1)}ResponseDto> {\n`;

    code += `    // TODO: Implement ${summary}\n\n`;
    code += `    return {\n`;
    code += `      success: true,\n`;
    code += `      data: {},\n`;
    code += `    };\n`;
    code += `  }\n`;

    code += `}\n`;

    return code;
  }

  /**
   * Generate Spring Boot controller
   */
  private generateSpringBootRoute(
    operation: { path: string; method: string; details: Record<string, unknown> },
    options?: FrameworkOptions
  ): string {
    const { path, method, details } = operation;
    const summary = (details.summary as string) || operationId;
    const description = (details.description as string) || '';
    const operationId = (details.operationId as string) || 'handler';

    let code = `/**\n`;
    code += ` * ${summary}\n`;
    if (description) {
      code += ` * ${description}\n`;
    }
    code += ` */\n`;

    code += `package com.example.api.controller;\n\n`;

    code += `import org.springframework.http.ResponseEntity;\n`;
    code += `import org.springframework.web.bind.annotation.*;\n\n`;

    // Generate DTO class
    code += `// Request DTO\n`;
    code += `public class ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}Request {\n`;
    code += `    // TODO: Define properties based on OpenAPI specification\n`;
    code += `}\n\n`;

    code += `// Response DTO\n`;
    code += `public class ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}Response {\n`;
    code += `    private boolean success;\n`;
    code += `    private Object data;\n`;
    code += `    \n`;
    code += `    // Getters and setters\n`;
    code += `    public boolean isSuccess() { return success; }\n`;
    code += `    public void setSuccess(boolean success) { this.success = success; }\n`;
    code += `    public Object getData() { return data; }\n`;
    code += `    public void setData(Object data) { this.data = data; }\n`;
    code += `}\n\n`;

    // Generate controller
    code += `@RestController\n`;
    code += `@RequestMapping("${this.extractControllerPath(path)}")\n`;
    code += `public class ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}Controller {\n\n`;

    const methodMappings: Record<string, string> = {
      GET: '@GetMapping',
      POST: '@PostMapping',
      PUT: '@PutMapping',
      PATCH: '@PatchMapping',
      DELETE: '@DeleteMapping'
    };

    code += `  ${methodMappings[method] || '@GetMapping'}("${this.extractActionPath(path)}")\n`;
    code += `  public ResponseEntity<${operationId.charAt(0).toUpperCase() + operationId.slice(1)}Response> ${operationId}(\n`;

    const paramList: string[] = [];
    const parameters = details.parameters as unknown[] | undefined;

    if (parameters) {
      for (const param of parameters) {
        const p = param as Record<string, unknown>;
        const paramType = this.mapToJavaType((p.schema as Record<string, unknown>)?.type as string || 'string');
        if (p.in === 'path') {
          paramList.push(`@PathVariable String ${p.name}`);
        } else if (p.in === 'query') {
          paramList.push(`@RequestParam(required = ${!p.required}) ${paramType} ${p.name}`);
        }
      }
    }

    if (details.requestBody) {
      paramList.push(`@RequestBody ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}Request request`);
    }

    code += `    ${paramList.join(',\n      ')}\n`;
    code += `  ) {\n`;

    code += `    // TODO: Implement ${summary}\n\n`;
    code += `    ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}Response response = new ${operationId.charAt(0).toUpperCase() + operationId.slice(1)}Response();\n`;
    code += `    response.setSuccess(true);\n`;
    code += `    response.setData(new Object());\n`;
    code += `    \n`;
    code += `    return ResponseEntity.ok(response);\n`;
    code += `  }\n`;

    code += `}\n`;

    return code;
  }

  /**
   * Generate Gin route handler
   */
  private generateGinRoute(
    operation: { path: string; method: string; details: Record<string, unknown> },
    options?: FrameworkOptions
  ): string {
    const { path, method, details } = operation;
    const summary = (details.summary as string) || operationId;
    const description = (details.description as string) || '';
    const operationId = (details.operationId as string) || 'handler';

    let code = `// ${summary}`;

    if (description) {
      code += `\n// ${description}`;
    }
    code += `\n`;

    code += `package handler\n\n`;

    code += `import (\n`;
    code += `    "net/http"\n`;
    code += `    "github.com/gin-gonic/gin"\n`;
    code += `)\n\n`;

    code += `// ${operationId} handles ${method} ${path}\n`;
    code += `func ${operationId}(c *gin.Context) {\n`;

    if (options?.addErrorHandling !== false) {
      code += `    defer func() {\n`;
      code += `        if err := recover(); err != nil {\n`;
      code += `            c.JSON(http.StatusInternalServerError, gin.H{\n`;
      code += `                "error": "Internal server error",\n`;
      code += `            })\n`;
      code += `        }\n`;
      code += `    }()\n`;
      code += `\n`;
    }

    // Extract parameters
    const parameters = details.parameters as unknown[] | undefined;
    if (parameters) {
      for (const param of parameters) {
        const p = param as Record<string, unknown>;
        if (p.in === 'path') {
          code += `    ${p.name} := c.Param("${p.name}")\n`;
        } else if (p.in === 'query') {
          code += `    ${p.name} := c.Query("${p.name}")\n`;
        } else if (p.in === 'header') {
          code += `    ${p.name} := c.GetHeader("${p.name}")\n`;
        }
      }
      code += `\n`;
    }

    code += `    // TODO: Implement ${summary}\n\n`;
    code += `    c.JSON(http.StatusOK, gin.H{\n`;
    code += `        "success": true,\n`;
    code += `        "data": gin.H{\n`;
    code += `            // TODO: Return response data\n`;
    code += `        },\n`;
    code += `    })\n`;
    code += `}\n`;

    return code;
  }

  /**
   * Map OpenAPI type to Python type
   */
  private mapToPythonType(type: string): string {
    const mapping: Record<string, string> = {
      'string': 'str',
      'integer': 'int',
      'number': 'float',
      'boolean': 'bool',
      'array': 'list',
      'object': 'dict'
    };
    return mapping[type.toLowerCase()] || 'str';
  }

  /**
   * Map OpenAPI type to Java type
   */
  private mapToJavaType(type: string): string {
    const mapping: Record<string, string> = {
      'string': 'String',
      'integer': 'Integer',
      'number': 'Double',
      'boolean': 'Boolean',
      'array': 'List',
      'object': 'Object'
    };
    return mapping[type.toLowerCase()] || 'String';
  }

  /**
   * Extract controller path from full path
   */
  private extractControllerPath(path: string): string {
    const parts = path.split('/').filter(Boolean);
    return parts.length > 1 ? '/' + parts.slice(0, -1).join('/') : '';
  }

  /**
   * Extract action path from full path
   */
  private extractActionPath(path: string): string {
    const parts = path.split('/').filter(Boolean);
    return parts.length > 1 ? parts.slice(-1)[0].replace(/\{([^}]+)\}/g, ':$1') : path;
  }

  /**
   * Extract tag from path
   */
  private extractTag(path: string): string {
    const parts = path.split('/').filter(Boolean);
    return parts[0] || 'Default';
  }
}
