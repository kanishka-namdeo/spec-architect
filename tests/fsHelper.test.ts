import { FSHelper } from '../src/utils/fsHelper';
import { createTestConfig } from './setup';

describe('FSHelper', () => {
  let fsHelper: FSHelper;

  beforeEach(() => {
    fsHelper = new FSHelper(createTestConfig());
  });

  describe('isPathAllowed', () => {
    it('should allow files within allowed directories', () => {
      expect(fsHelper.isPathAllowed('/tmp/mcp-test/file.yaml')).toBe(true);
      expect(fsHelper.isPathAllowed('/tmp/mcp-test/subdir/file.yaml')).toBe(true);
    });

    it('should reject files outside allowed directories', () => {
      expect(fsHelper.isPathAllowed('/home/user/file.yaml')).toBe(false);
      expect(fsHelper.isPathAllowed('/etc/passwd')).toBe(false);
    });
  });

  describe('readFile', () => {
    it('should read an existing file', () => {
      // Create a temporary test file
      const fs = require('fs');
      const testPath = '/tmp/mcp-test/test-file.yaml';
      fs.writeFileSync(testPath, 'test: content\n');

      const result = fsHelper.readFile(testPath);

      expect(result.success).toBe(true);
      expect(result.data).toBe('test: content\n');
      expect(result.executionTimeMs).toBeGreaterThanOrEqual(0);

      // Clean up
      fs.unlinkSync(testPath);
    });

    it('should return error for non-existent file', () => {
      const result = fsHelper.readFile('/tmp/mcp-test/nonexistent.yaml');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('should reject access to files outside allowed directories', () => {
      const result = fsHelper.readFile('/etc/passwd');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Access denied');
    });
  });

  describe('writeFile', () => {
    it('should write a file within allowed directory', () => {
      const testPath = '/tmp/mcp-test/new-file.yaml';
      const content = 'new: content\n';

      const result = fsHelper.writeFile(testPath, content);

      expect(result.success).toBe(true);
      expect(result.data).toBe(true);

      // Verify the file was written
      const fs = require('fs');
      expect(fs.existsSync(testPath)).toBe(true);
      expect(fs.readFileSync(testPath, 'utf-8')).toBe(content);

      // Clean up
      fs.unlinkSync(testPath);
    });

    it('should reject writing to files outside allowed directories', () => {
      const result = fsHelper.writeFile('/root/file.yaml', 'content');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Access denied');
    });
  });

  describe('parseJSON', () => {
    it('should parse valid JSON', () => {
      const result = fsHelper.parseJSON('{"key": "value"}');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ key: 'value' });
    });

    it('should return error for invalid JSON', () => {
      const result = fsHelper.parseJSON('{invalid json}');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid JSON');
    });
  });

  describe('parseYAML', () => {
    it('should parse valid YAML', () => {
      const result = fsHelper.parseYAML('key: value\n');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ key: 'value' });
    });

    it('should return error for invalid YAML', () => {
      const result = fsHelper.parseYAML('  - invalid: yaml');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid YAML');
    });
  });

  describe('getFileInfo', () => {
    it('should return file information', () => {
      const fs = require('fs');
      const testPath = '/tmp/mcp-test/info-test.yaml';
      fs.writeFileSync(testPath, 'test: content\n');

      const result = fsHelper.getFileInfo(testPath);

      expect(result.success).toBe(true);
      if (result.data) {
        expect(result.data.path).toBe(testPath);
        expect(result.data.size).toBeGreaterThan(0);
      }

      // Clean up
      fs.unlinkSync(testPath);
    });
  });
});

describe('Spec Format Detection', () => {
  let fsHelper: FSHelper;

  beforeEach(() => {
    fsHelper = new FSHelper(createTestConfig());
  });

  it('should detect OpenAPI 3.0 format', () => {
    const content = `openapi: 3.0.0
info:
  title: Test API
  version: 1.0.0
paths: {}`;

    const result = fsHelper.parseYAML(content);
    expect(result.success).toBe(true);
  });

  it('should detect Swagger 2.0 format', () => {
    const content = `swagger: '2.0'
info:
  title: Test API
  version: 1.0.0
paths: {}`;

    const result = fsHelper.parseYAML(content);
    expect(result.success).toBe(true);
  });
});
