// Core type definitions for MCP Spec Architect

export interface ServerConfig {
  allowedDirs: string[];
  maxFileSizeMB: number;
  enableCache: boolean;
  cacheTTLSeconds: number;
}

export interface SpecFileInfo {
  path: string;
  format: SpecFormat;
  version?: string;
  title?: string;
  description?: string;
  size: number;
  lastModified: Date;
}

export enum SpecFormat {
  OPENAPI_V2 = 'openapi_v2',
  OPENAPI_V3 = 'openapi_v3',
  ASYNCAPI = 'asyncapi',
  GRAPHQL_SDL = 'graphql_sdl',
  JSON_SCHEMA = 'json_schema',
  PROTOBUF = 'protobuf',
  UNKNOWN = 'unknown'
}

export interface ParsedSpecStructure {
  format: SpecFormat;
  info: {
    title: string;
    version: string;
    description?: string;
  };
  endpoints?: EndpointSummary[];
  schemas?: SchemaSummary[];
  operations?: OperationSummary[];
  queries?: GraphQLQuerySummary[];
  mutations?: GraphQLQuerySummary[];
  subscriptions?: GraphQLQuerySummary[];
  services?: ServiceSummary[];
}

export interface EndpointSummary {
  path: string;
  methods: string[];
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  deprecated?: boolean;
  parameters?: ParameterSummary[];
  requestBody?: RequestBodySummary;
  responses?: ResponseSummary[];
}

export interface ParameterSummary {
  name: string;
  in: string;
  required: boolean;
  deprecated?: boolean;
  schema?: SchemaSummary;
}

export interface RequestBodySummary {
  required: boolean;
  contentTypes: string[];
  schema?: SchemaSummary;
}

export interface ResponseSummary {
  statusCode: string;
  description: string;
  schema?: SchemaSummary;
}

export interface SchemaSummary {
  name: string;
  type?: string;
  format?: string;
  description?: string;
  deprecated?: boolean;
  properties?: SchemaSummary[];
  items?: SchemaSummary;
  required?: string[];
  enum?: string[];
  oneOf?: SchemaSummary[];
  allOf?: SchemaSummary[];
  anyOf?: SchemaSummary[];
  $ref?: string;
}

export interface OperationSummary {
  id: string;
  type: 'http' | 'graphql' | 'websocket';
  name: string;
  description?: string;
  inputSchema?: SchemaSummary;
  outputSchema?: SchemaSummary;
  tags?: string[];
}

export interface GraphQLQuerySummary {
  name: string;
  description?: string;
  arguments?: GraphQLArgument[];
  type: string;
  deprecated?: boolean;
}

export interface GraphQLArgument {
  name: string;
  type: string;
  description?: string;
  defaultValue?: string;
  required: boolean;
}

export interface ServiceSummary {
  name: string;
  package?: string;
  methods: MethodSummary[];
}

export interface MethodSummary {
  name: string;
  inputType: string;
  outputType: string;
  description?: string;
  options?: Record<string, unknown>;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  format: SpecFormat;
}

export interface ValidationError {
  path: string;
  message: string;
  code: string;
  line?: number;
  column?: number;
}

export interface ValidationWarning {
  path: string;
  message: string;
  code: string;
  suggestion?: string;
}

export interface CodeGenerationOptions {
  specPath: string;
  targetLanguage: TargetLanguage;
  outputPath?: string;
  options?: LanguageOptions;
}

export enum TargetLanguage {
  TYPESCRIPT = 'typescript',
  PYTHON = 'python',
  GO = 'go',
  JAVA = 'java',
  RUST = 'rust',
  CSHARP = 'csharp'
}

export interface LanguageOptions {
  namespace?: string;
  package?: string;
  module?: string;
  generateComments?: boolean;
  useBrandedTypes?: boolean;
  handleNullability?: boolean;
}

export interface RouteScaffoldOptions {
  specPath: string;
  operationId: string;
  framework: Framework;
  options?: FrameworkOptions;
}

export enum Framework {
  EXPRESS = 'express',
  FASTAPI = 'fastapi',
  NESTJS = 'nestjs',
  SPRING_BOOT = 'spring_boot',
  GIN = 'gin',
  KOAFAN = 'koa_fan'
}

export interface FrameworkOptions {
  addValidation?: boolean;
  addErrorHandling?: boolean;
  addLogging?: boolean;
  outputDir?: string;
}

export interface SchemaRef {
  specPath: string;
  ref: string;
  resolved?: SchemaSummary;
}

export interface ToolResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  executionTimeMs: number;
}

export interface CachedEntry<T> {
  data: T;
  timestamp: number;
  path: string;
}
