# Contributing to MCP Spec Architect

Thank you for your interest in contributing to MCP Spec Architect! This document provides guidelines and instructions for contributing to this project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Submitting Changes](#submitting-changes)
- [Style Guidelines](#style-guidelines)
- [Testing](#testing)
- [Documentation](#documentation)
- [Release Process](#release-process)

## Code of Conduct

This project adheres to the Contributor Covenant [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code. Please report unacceptable behavior to maintainers@spec-architect.io.

## Getting Started

Before you begin, please review the project README to understand what MCP Spec Architect does and its architecture. This will help you understand the context of the changes you want to make.

### Finding Issues to Work On

You can start by looking at issues labeled with:
- `good first issue` - Small, beginner-friendly tasks
- `help wanted` - Tasks that need community contribution
- `enhancement` - New feature requests
- `bug` - Things that need fixing

## Development Setup

Follow these steps to set up your development environment:

1. **Fork the repository**

   Click the "Fork" button on the GitHub repository page to create your own fork of the repository.

2. **Clone your fork**

   ```bash
   git clone https://github.com/YOUR-USERNAME/spec-architect.git
   cd spec-architect
   ```

3. **Add the upstream remote**

   ```bash
   git remote add upstream https://github.com/mcp-spec-architect/spec-architect.git
   ```

4. **Install dependencies**

   ```bash
   npm install
   ```

5. **Create a feature branch**

   ```bash
   git checkout -b feature/your-feature-name
   ```

## Making Changes

1. **Keep your fork up to date**

   ```bash
   git fetch upstream
   git merge upstream/main
   ```

2. **Make your changes**

   Follow the style guidelines below when making changes to the codebase.

3. **Test your changes**

   Run the test suite to ensure your changes don't break existing functionality:

   ```bash
   npm test
   ```

4. **Run linting and formatting**

   ```bash
   npm run lint
   npm run format
   ```

## Submitting Changes

1. **Commit your changes**

   Write clear, descriptive commit messages following the [Conventional Commits](https://www.conventionalcommits.org/) format:

   ```
   feat: add new OpenAPI validation rule
   fix: resolve memory leak in spec parsing
   docs: update installation instructions
   refactor: improve type generation performance
   ```

2. **Push your branch**

   ```bash
   git push origin feature/your-feature-name
   ```

3. **Create a Pull Request**

   Go to the GitHub repository and click "New Pull Request". Fill out the template completely and describe your changes in detail.

4. **Respond to feedback**

   Maintainers may request changes to your pull request. Please be responsive and address their feedback.

## Style Guidelines

### TypeScript

- Use TypeScript strict mode
- Prefer interfaces over type aliases for object types
- Use explicit return types for public functions
- Use async/await instead of promise chains
- Handle errors explicitly with try/catch

### Code Style

- Use Prettier for code formatting (configured in the project)
- Use ESLint for linting (configured in the project)
- Write self-documenting code with clear variable names
- Add JSDoc comments for public APIs
- Keep functions small and focused (single responsibility)

### Git Commits

- Use conventional commit messages
- Keep commits atomic (one logical change per commit)
- Write meaningful commit descriptions
- Reference issue numbers when applicable

## Testing

All new features must include tests. We use Jest for testing:

- **Unit tests**: Test individual functions and modules
- **Integration tests**: Test tool interactions
- **End-to-end tests**: Test complete workflows

Run tests with:

```bash
npm test              # Run all tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage report
```

Aim for high test coverage for new code. Strive for:
- 90%+ line coverage for new modules
- 100% coverage for critical paths
- Meaningful test cases, not just coverage for coverage's sake

## Documentation

Update documentation when you make changes:

- Update README.md if adding new features or changing usage
- Add JSDoc comments for new public APIs
- Update type definitions with complete descriptions
- Add examples for new tools or features

Generate API documentation with:

```bash
npm run docs:generate
```

## Release Process

Maintainers follow this process for releases:

1. Update version number following SemVer
2. Update CHANGELOG.md with all changes
3. Create and push a version tag
4. CI/CD publishes to npm automatically

Do not create releases directly from feature branches. All releases come from the main branch after review.

## Questions?

If you have questions, feel free to:
- Open a GitHub Discussion
- Ask in the issue comments
- Email maintainers@spec-architect.io

Thank you for contributing to MCP Spec Architect!
