import { ServerConfig } from '../src/types';

// Set default environment variables for testing
process.env.ALLOWED_DIRS = '/tmp/mcp-test';
process.env.MAX_FILE_SIZE_MB = '10';
process.env.ENABLE_CACHE = 'true';
process.env.CACHE_TTL_SECONDS = '300';

// Global test timeout
jest.setTimeout(10000);

// Mock console.error to suppress MCP server messages during tests
const originalConsoleError = console.error;
beforeAll(() => {
  console.error = jest.fn();
});

afterAll(() => {
  console.error = originalConsoleError;
});

// Helper function to create test configuration
export function createTestConfig(overrides?: Partial<ServerConfig>): ServerConfig {
  return {
    allowedDirs: ['/tmp/mcp-test'],
    maxFileSizeMB: 10,
    enableCache: true,
    cacheTTLSeconds: 300,
    ...overrides,
  };
}
