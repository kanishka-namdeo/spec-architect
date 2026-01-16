# Security Policy

This document outlines the security practices and procedures for the MCP Spec Architect project.

## Supported Versions

The following versions of MCP Spec Architect are currently supported with security updates:

| Version | Supported |
|---------|-----------|
| 1.x     | :white_check_mark: Supported |
| < 1.0   | :x: Unsupported |

## Reporting a Vulnerability

We take the security of MCP Spec Architect seriously. If you believe you have found a security vulnerability, please report it to us through responsible disclosure practices.

### How to Report

1. **Do not** disclose the vulnerability publicly
2. **Do not** create a public GitHub issue for the vulnerability
3. Email your report to: security@spec-architect.io

### What to Include

When reporting a vulnerability, please include:
- A description of the vulnerability
- Steps to reproduce the issue
- Potential impact of the vulnerability
- Any known mitigations

### Response Timeline

We will acknowledge receipt of your report within 24 hours and will provide a timeline for the fix and disclosure. Our goal is to release a security patch within 7 days for critical vulnerabilities.

## Security Practices

### Input Validation

All specification files are validated before processing. The server includes:

- File size limits (configurable via MAX_FILE_SIZE_MB)
- Path validation to prevent directory traversal attacks
- Format-specific validation for different specification types

### Access Control

The server implements a security sandbox through the ALLOWED_DIRS environment variable:

- Only files within configured directories can be accessed
- Path traversal attempts are blocked
- Absolute and relative paths are validated

### Caching

Caching is disabled by default for sensitive environments. When enabled:

- Cached data is stored in memory only
- Cache entries have configurable TTL (default: 5 minutes)
- Cache is automatically invalidated when files change

### Dependencies

We maintain the security of our dependencies by:

- Regular dependency updates
- Automated vulnerability scanning
- Lock file management
- Minimal dependency footprint

## Best Practices for Users

When deploying MCP Spec Architect in production:

1. **Restrict ALLOWED_DIRS**: Only allow access to necessary directories
2. **Set appropriate file size limits**: Match your largest specification file
3. **Disable caching in sensitive environments**: Set ENABLE_CACHE=false
4. **Run in isolated environments**: Use containers or VMs for additional isolation
5. **Keep updated**: Always use the latest version of the package
6. **Monitor access**: Review logs for suspicious access patterns

## Environment Variables

| Variable | Default | Security Impact |
|----------|---------|-----------------|
| ALLOWED_DIRS | Current directory | Controls file system access scope |
| MAX_FILE_SIZE_MB | 10 | Limits file processing size |
| ENABLE_CACHE | true | Controls in-memory caching |
| CACHE_TTL_SECONDS | 300 | Cache entry lifetime |

## Compliance

MCP Spec Architect is designed with privacy and security in mind:

- No data is sent to external servers
- All processing is local to the running environment
- No telemetry or analytics are collected
- No external network requests are made during normal operation

## Acknowledgments

We would like to thank security researchers and community members who help us maintain the security of MCP Spec Architect. If you report a vulnerability and it is addressed, you will be acknowledged in our security release notes (unless you prefer to remain anonymous).

## Contact

For security-related questions or concerns:
- Email: security@spec-architect.io
- GitHub: https://github.com/mcp-spec-architect/spec-architect/issues

For non-security issues, please use the regular issue tracker at https://github.com/mcp-spec-architect/spec-architect/issues.
