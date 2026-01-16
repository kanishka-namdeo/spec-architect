import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';
import * as glob from 'glob';
import { Minimatch } from 'minimatch';
import {
  ServerConfig,
  SpecFileInfo,
  SpecFormat,
  CachedEntry,
  ToolResult
} from '../types';

// In-memory cache for parsed specs
const specCache = new Map<string, CachedEntry<unknown>>();

export class FSHelper {
  private config: ServerConfig;

  constructor(config: ServerConfig) {
    this.config = config;
  }

  /**
   * Check if a path is within allowed directories
   */
  isPathAllowed(filePath: string): boolean {
    const absolutePath = path.isAbsolute(filePath)
      ? filePath
      : path.resolve(process.cwd(), filePath);

    return this.config.allowedDirs.some(allowedDir => {
      const normalizedAllowed = path.normalize(allowedDir).replace(/\/$/, '');
      const normalizedPath = path.normalize(absolutePath).replace(/\/$/, '');
      return normalizedPath.startsWith(normalizedAllowed + path.sep) ||
             normalizedPath === normalizedAllowed;
    });
  }

  /**
   * Read file contents safely
   */
  readFile(filePath: string): ToolResult<string> {
    const startTime = Date.now();

    try {
      if (!this.isPathAllowed(filePath)) {
        return {
          success: false,
          error: `Access denied: File path "${filePath}" is not within allowed directories`,
          executionTimeMs: Date.now() - startTime
        };
      }

      const absolutePath = path.isAbsolute(filePath)
        ? filePath
        : path.resolve(process.cwd(), filePath);

      if (!fs.existsSync(absolutePath)) {
        return {
          success: false,
          error: `File not found: "${absolutePath}"`,
          executionTimeMs: Date.now() - startTime
        };
      }

      const stats = fs.statSync(absolutePath);
      const maxSizeBytes = this.config.maxFileSizeMB * 1024 * 1024;

      if (stats.size > maxSizeBytes) {
        return {
          success: false,
          error: `File size exceeds maximum allowed size of ${this.config.maxFileSizeMB}MB`,
          executionTimeMs: Date.now() - startTime
        };
      }

      const content = fs.readFileSync(absolutePath, 'utf-8');

      return {
        success: true,
        data: content,
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to read file: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Write file contents safely
   */
  writeFile(filePath: string, content: string): ToolResult<boolean> {
    const startTime = Date.now();

    try {
      if (!this.isPathAllowed(filePath)) {
        return {
          success: false,
          error: `Access denied: Cannot write to "${filePath}" - not within allowed directories`,
          executionTimeMs: Date.now() - startTime
        };
      }

      const absolutePath = path.isAbsolute(filePath)
        ? filePath
        : path.resolve(process.cwd(), filePath);

      const dir = path.dirname(absolutePath);

      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(absolutePath, content, 'utf-8');

      return {
        success: true,
        data: true,
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to write file: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Find spec files in allowed directories
   */
  findSpecFiles(patterns: string[]): ToolResult<string[]> {
    const startTime = Date.now();

    try {
      const foundFiles: string[] = [];

      for (const pattern of patterns) {
        for (const allowedDir of this.config.allowedDirs) {
          const fullPattern = path.join(allowedDir, pattern);
          const matches = glob.sync(fullPattern);

          for (const match of matches) {
            if (this.isPathAllowed(match) && !foundFiles.includes(match)) {
              foundFiles.push(match);
            }
          }
        }
      }

      return {
        success: true,
        data: foundFiles.sort(),
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to find files: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Get file information
   */
  getFileInfo(filePath: string): ToolResult<SpecFileInfo> {
    const startTime = Date.now();

    try {
      const absolutePath = path.isAbsolute(filePath)
        ? filePath
        : path.resolve(process.cwd(), filePath);

      if (!fs.existsSync(absolutePath)) {
        return {
          success: false,
          error: `File not found: "${absolutePath}"`,
          executionTimeMs: Date.now() - startTime
        };
      }

      const stats = fs.statSync(absolutePath);
      const format = detectSpecFormat(absolutePath, '');

      const fileInfo: SpecFileInfo = {
        path: absolutePath,
        format: format,
        size: stats.size,
        lastModified: stats.mtime
      };

      return {
        success: true,
        data: fileInfo,
        executionTimeMs: Date.now() - startTime
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to get file info: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: Date.now() - startTime
      };
    }
  }

  /**
   * Parse JSON safely
   */
  parseJSON(content: string): ToolResult<unknown> {
    try {
      return {
        success: true,
        data: JSON.parse(content),
        executionTimeMs: 0
      };
    } catch (error) {
      return {
        success: false,
        error: `Invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: 0
      };
    }
  }

  /**
   * Parse YAML safely
   */
  parseYAML(content: string): ToolResult<unknown> {
    try {
      const result = yaml.parse(content);
      return {
        success: true,
        data: result,
        executionTimeMs: 0
      };
    } catch (error) {
      return {
        success: false,
        error: `Invalid YAML: ${error instanceof Error ? error.message : String(error)}`,
        executionTimeMs: 0
      };
    }
  }

  /**
   * Get cached data if valid
   */
  getFromCache<T>(key: string): T | null {
    if (!this.config.enableCache) {
      return null;
    }

    const entry = specCache.get(key);
    if (!entry) {
      return null;
    }

    const age = Date.now() - entry.timestamp;
    const ttl = this.config.cacheTTLSeconds * 1000;

    if (age > ttl) {
      specCache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  /**
   * Store data in cache
   */
  setCache<T>(key: string, data: T, filePath: string): void {
    if (!this.config.enableCache) {
      return;
    }

    specCache.set(key, {
      data,
      timestamp: Date.now(),
      path: filePath
    });
  }

  /**
   * Clear cache for a specific file
   */
  invalidateCache(filePath: string): void {
    const absolutePath = path.isAbsolute(filePath)
      ? filePath
      : path.resolve(process.cwd(), filePath);

    for (const [key, entry] of specCache.entries()) {
      if (entry.path === absolutePath) {
        specCache.delete(key);
      }
    }
  }
}

/**
 * Detect the format of a spec file based on content and extension
 */
export function detectSpecFormat(filePath: string, content?: string): SpecFormat {
  const extension = path.extname(filePath).toLowerCase();

  // Try to read content if not provided
  const fileContent = content;
  if (!fileContent && fs.existsSync(filePath)) {
    try {
      const buffer = fs.readFileSync(filePath, 'utf-8');
      return detectSpecFormat(filePath, buffer);
    } catch {
      // Continue with extension-based detection
    }
  }

  // Protobuf detection
  if (extension === '.proto') {
    return SpecFormat.PROTOBUF;
  }

  // GraphQL detection
  if (extension === '.graphql' || extension === '.gql' || extension === '.graphqls') {
    return SpecFormat.GRAPHQL_SDL;
  }

  // JSON Schema detection
  if (extension === '.schema.json' || filePath.includes('schema.json')) {
    return SpecFormat.JSON_SCHEMA;
  }

  // Try to parse as JSON or YAML to detect format
  if (fileContent) {
    try {
      // Try JSON first
      const jsonContent = JSON.parse(fileContent);

      // Check for OpenAPI 2.0 (Swagger)
      if (jsonContent.swagger === '2.0') {
        return SpecFormat.OPENAPI_V2;
      }

      // Check for OpenAPI 3.x
      if (jsonContent.openapi && jsonContent.openapi.startsWith('3.')) {
        return SpecFormat.OPENAPI_V3;
      }

      // Check for AsyncAPI
      if (jsonContent.asyncapi && jsonContent.asyncapi.startsWith('2.')) {
        return SpecFormat.ASYNCAPI;
      }

      // Check for JSON Schema
      if (jsonContent.$schema && jsonContent.$schema.includes('json-schema')) {
        return SpecFormat.JSON_SCHEMA;
      }
    } catch {
      // Not valid JSON, try YAML
    }

    try {
      const yamlContent = yaml.parse(fileContent);

      if (yamlContent) {
        // Check for OpenAPI 2.0 (Swagger)
        if (yamlContent.swagger === '2.0') {
          return SpecFormat.OPENAPI_V2;
        }

        // Check for OpenAPI 3.x
        if (yamlContent.openapi && yamlContent.openapi.startsWith('3.')) {
          return SpecFormat.OPENAPI_V3;
        }

        // Check for AsyncAPI
        if (yamlContent.asyncapi && yamlContent.asyncapi.startsWith('2.')) {
          return SpecFormat.ASYNCAPI;
        }

        // Check for GraphQL
        if (yamlContent.type === 'graphql' || yamlContent.schema) {
          return SpecFormat.GRAPHQL_SDL;
        }
      }
    } catch {
      // Not valid YAML either
    }
  }

  // AsyncAPI detection by filename
  if (filePath.toLowerCase().includes('asyncapi')) {
    return SpecFormat.ASYNCAPI;
  }

  // OpenAPI detection by filename
  if (filePath.toLowerCase().includes('openapi') || filePath.toLowerCase().includes('swagger')) {
    return SpecFormat.OPENAPI_V3; // Default to v3
  }

  return SpecFormat.UNKNOWN;
}

/**
 * Parse a spec file and return its content as an object
 */
export async function parseSpecFile(filePath: string, fsHelper: FSHelper): Promise<ToolResult<unknown>> {
  const startTime = Date.now();

  // Check cache first
  const cached = fsHelper.getFromCache<unknown>(`parse:${filePath}`);
  if (cached) {
    return {
      success: true,
      data: cached,
      executionTimeMs: Date.now() - startTime
    };
  }

  // Read file
  const readResult = fsHelper.readFile(filePath);
  if (!readResult.success || !readResult.data) {
    return {
      success: false,
      error: readResult.error,
      executionTimeMs: Date.now() - startTime
    };
  }

  const content = readResult.data;
  const extension = path.extname(filePath).toLowerCase();

  // Parse based on extension
  let parsed: unknown;

  if (extension === '.json') {
    const jsonResult = fsHelper.parseJSON(content);
    if (!jsonResult.success || !jsonResult.data) {
      return {
        success: false,
        error: jsonResult.error,
        executionTimeMs: Date.now() - startTime
      };
    }
    parsed = jsonResult.data;
  } else if (extension === '.yaml' || extension === '.yml') {
    const yamlResult = fsHelper.parseYAML(content);
    if (!yamlResult.success || !yamlResult.data) {
      return {
        success: false,
        error: yamlResult.error,
        executionTimeMs: Date.now() - startTime
      };
    }
    parsed = yamlResult.data;
  } else if (extension === '.graphql' || extension === '.gql' || extension === '.graphqls') {
    // GraphQL SDL is text-based, return as-is
    parsed = content;
  } else if (extension === '.proto') {
    // Protobuf is text-based, return as-is
    parsed = content;
  } else {
    // Try JSON first, then YAML
    const jsonResult = fsHelper.parseJSON(content);
    if (jsonResult.success && jsonResult.data) {
      parsed = jsonResult.data;
    } else {
      const yamlResult = fsHelper.parseYAML(content);
      if (yamlResult.success && yamlResult.data) {
        parsed = yamlResult.data;
      } else {
        return {
          success: false,
          error: 'Unable to parse file: unsupported format',
          executionTimeMs: Date.now() - startTime
        };
      }
    }
  }

  // Cache the result
  fsHelper.setCache(`parse:${filePath}`, parsed, filePath);

  return {
    success: true,
    data: parsed,
    executionTimeMs: Date.now() - startTime
  };
}

/**
 * Generate a cache key from parameters
 */
export function generateCacheKey(...params: (string | number | boolean)[]): string {
  return params.join(':');
}
