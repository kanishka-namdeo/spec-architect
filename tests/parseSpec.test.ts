import { ParseSpecTool } from '../src/tools/parseSpec';
import { FSHelper } from '../src/utils/fsHelper';
import { createTestConfig } from './setup';
import * as fs from 'fs';

describe('ParseSpecTool', () => {
  let fsHelper: FSHelper;
  let parseSpecTool: ParseSpecTool;

  beforeEach(() => {
    fsHelper = new FSHelper(createTestConfig());
    parseSpecTool = new ParseSpecTool(fsHelper);
  });

  describe('parseSpec', () => {
    it('should parse a valid OpenAPI 3.0 specification', async () => {
      const testPath = '/tmp/mcp-test/petstore.yaml';
      const yaml = `openapi: 3.0.0
info:
  title: Pet Store API
  version: 1.0.0
paths:
  /pets:
    get:
      summary: List pets
      operationId: listPets
      responses:
        '200':
          description: Success`;

      fs.writeFileSync(testPath, yaml);

      const result = await parseSpecTool.parseSpec({ path: testPath });

      expect(result.success).toBe(true);
      if (result.data) {
        expect(result.data.format).toBe('openapi_v3');
        expect(result.data.info.title).toBe('Pet Store API');
        expect(result.data.info.version).toBe('1.0.0');
        expect(result.data.endpoints).toHaveLength(1);
        expect(result.data.endpoints?.[0].path).toBe('/pets');
        expect(result.data.endpoints?.[0].methods).toContain('GET');
        expect(result.data.endpoints?.[0].operationId).toBe('listPets');
      }

      fs.unlinkSync(testPath);
    });

    it('should parse a valid Swagger 2.0 specification', async () => {
      const testPath = '/tmp/mcp-test/swagger.yaml';
      const yaml = `swagger: '2.0'
info:
  title: Test API
  version: 1.0.0
paths:
  /test:
    get:
      summary: Test endpoint
      operationId: testEndpoint
      responses:
        '200':
          description: Success
definitions:
  TestModel:
    type: object
    properties:
      id:
        type: string`;

      fs.writeFileSync(testPath, yaml);

      const result = await parseSpecTool.parseSpec({ path: testPath });

      expect(result.success).toBe(true);
      if (result.data) {
        expect(result.data.format).toBe('openapi_v2');
        expect(result.data.schemas).toHaveLength(1);
        expect(result.data.schemas?.[0].name).toBe('TestModel');
      }

      fs.unlinkSync(testPath);
    });

    it('should return error for non-existent file', async () => {
      const result = await parseSpecTool.parseSpec({ path: '/tmp/mcp-test/nonexistent.yaml' });

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('should parse JSON specification', async () => {
      const testPath = '/tmp/mcp-test/openapi.json';
      const json = JSON.stringify({
        openapi: '3.0.0',
        info: {
          title: 'Test API',
          version: '1.0.0'
        },
        paths: {}
      }, null, 2);

      fs.writeFileSync(testPath, json);

      const result = await parseSpecTool.parseSpec({ path: testPath });

      expect(result.success).toBe(true);
      if (result.data) {
        expect(result.data.info.title).toBe('Test API');
      }

      fs.unlinkSync(testPath);
    });
  });
});
