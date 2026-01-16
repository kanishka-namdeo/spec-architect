# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-17

### Added

- Initial release of MCP Spec Architect
- Full support for OpenAPI 2.0 (Swagger) and OpenAPI 3. GraphQL SDL schema parsing0 specifications
- and analysis
- JSON Schema validation and type generation
- AsyncAPI 2.0 support for event-driven APIs
- Protocol Buffer file support
- Type generation for TypeScript, Python, Go, Java, Rust, and C#
- Route scaffolding for Express.js, FastAPI, NestJS, Spring Boot, and Gin frameworks
- Specification validation with detailed error and warning reporting
- File system utilities with security sandboxing
- Comprehensive configuration options through environment variables
- Example specifications for OpenAPI and GraphQL
- Test suite with Jest
- ESLint configuration for code quality
- Prettier configuration for code formatting
- TypeDoc configuration for API documentation

### Features

- **parse_spec**: Extract API structure from specification files
- **validate_spec**: Validate specifications for correctness and best practices
- **generate_types**: Generate type definitions in multiple languages
- **scaffold_route**: Generate route handlers from specifications
- **list_specs**: Discover specification files in allowed directories
- **get_spec_info**: Get detailed information about spec files
- **detect_format**: Automatically detect specification format
- **create_spec**: Create new specifications from templates
- **update_spec**: Modify existing specifications
- **lint_spec**: Lint specifications for best practices

### Compatibility

- Claude Desktop
- Cursor
- Trae
- VS Code with GitHub Copilot
- Any other editor or IDE supporting MCP protocol

### Supported Platforms

- macOS (Darwin) - x64 and ARM64
- Linux - x64 and ARM64
- Windows - x64

### Requirements

- Node.js 18.0.0 or higher

[1.0.0]: https://github.com/mcp-spec-architect/spec-architect/releases/tag/v1.0.0
