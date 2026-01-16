import { ScaffoldRouteTool } from '../src/tools/scaffoldRoute';
import { FSHelper } from '../src/utils/fsHelper';
import { createTestConfig } from './setup';
import * as fs from 'fs';

describe('ScaffoldRouteTool', () => {
  let fsHelper: FSHelper;
  let scaffoldRouteTool: ScaffoldRouteTool;

  beforeEach(() => {
    fsHelper = new FSHelper(createTestConfig());
    scaffoldRouteTool = new ScaffoldRouteTool(fsHelper);
  });

  describe('scaffoldRoute', () => {
    it('should scaffold an Express route handler', async () => {
      const testPath = '/tmp/mcp-test/test-api.yaml';
      const yaml = `openapi: 3.0.0
info:
  title: Test API
  version: 1.0.0
paths:
  /users:
    post:
      summary: Create a user
      operationId: createUser
      description: Creates a new user in the system
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                name:
                  type: string
                email:
                  type: string
      responses:
        '201':
          description: User created`;

      fs.writeFileSync(testPath, yaml);

      const result = await scaffoldRouteTool.scaffoldRoute({
        specPath: testPath,
        operationId: 'createUser',
        framework: 'express'
      });

      expect(result.success).toBe(true);
      if (result.data) {
        expect(result.data).toContain('express');
        expect(result.data).toContain('createUser');
        expect(result.data).toContain('Request');
        expect(result.data).toContain('Response');
      }

      fs.unlinkSync(testPath);
    });

    it('should scaffold a FastAPI route handler', async () => {
      const testPath = '/tmp/mcp-test/test-api.yaml';
      const yaml = `openapi: 3.0.0
info:
  title: Test API
  version: 1.0.0
paths:
  /items/{itemId}:
    get:
      summary: Get item
      operationId: getItem
      parameters:
        - name: itemId
          in: path
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Success`;

      fs.writeFileSync(testPath, yaml);

      const result = await scaffoldRouteTool.scaffoldRoute({
        specPath: testPath,
        operationId: 'getItem',
        framework: 'fastapi'
      });

      expect(result.success).toBe(true);
      if (result.data) {
        expect(result.data).toContain('fastapi');
        expect(result.data).toContain('getItem');
        expect(result.data).toContain('APIRouter');
      }

      fs.unlinkSync(testPath);
    });

    it('should scaffold a NestJS controller', async () => {
      const testPath = '/tmp/mcp-test/test-api.yaml';
      const yaml = `openapi: 3.0.0
info:
  title: Test API
  version: 1.0.0
paths:
  /products:
    get:
      summary: List products
      operationId: listProducts
      responses:
        '200':
          description: Success`;

      fs.writeFileSync(testPath, yaml);

      const result = await scaffoldRouteTool.scaffoldRoute({
        specPath: testPath,
        operationId: 'listProducts',
        framework: 'nestjs'
      });

      expect(result.success).toBe(true);
      if (result.data) {
        expect(result.data).toContain('nestjs');
        expect(result.data).toContain('Controller');
        expect(result.data).toContain('Get');
      }

      fs.unlinkSync(testPath);
    });

    it('should return error for non-existent operation', async () => {
      const testPath = '/tmp/mcp-test/test-api.yaml';
      const yaml = `openapi: 3.0.0
info:
  title: Test API
  version: 1.0.0
paths:
  /test:
    get:
      summary: Test
      operationId: testOp`;

      fs.writeFileSync(testPath, yaml);

      const result = await scaffoldRouteTool.scaffoldRoute({
        specPath: testPath,
        operationId: 'nonExistentOp',
        framework: 'express'
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');

      fs.unlinkSync(testPath);
    });

    it('should return error for unsupported framework', async () => {
      const testPath = '/tmp/mcp-test/test-api.yaml';
      const yaml = `openapi: 3.0.0
info:
  title: Test API
  version: 1.0.0
paths:
  /test:
    get:
      summary: Test
      operationId: testOp`;

      fs.writeFileSync(testPath, yaml);

      const result = await scaffoldRouteTool.scaffoldRoute({
        specPath: testPath,
        operationId: 'testOp',
        framework: 'unsupported-framework'
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported framework');

      fs.unlinkSync(testPath);
    });
  });
});
