#!/usr/bin/env bash

# NPM Release Script for MCP Spec Architect
# This script helps prepare and publish the package to npm

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 MCP Spec Architect Release Script${NC}"
echo ""

# Check if user is logged in to npm
echo -e "${YELLOW}📦 Checking npm authentication...${NC}"
if ! npm whoami &> /dev/null; then
    echo -e "${RED}❌ You are not logged in to npm. Please run 'npm login' first.${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Logged in as $(npm whoami)${NC}"
echo ""

# Get current version
CURRENT_VERSION=$(node -p "require('./package.json').version")
echo -e "${YELLOW}📝 Current version: ${CURRENT_VERSION}${NC}"

# Ask for new version
echo -e "${YELLOW}📌 Enter new version (semver):${NC}"
echo -e "${YELLOW}   Options: patch, minor, major, or specific version${NC}"
read -r NEW_VERSION

if [[ "$NEW_VERSION" == "patch" ]]; then
    NEW_VERSION=$(npm version patch --no-git-tag-version)
elif [[ "$NEW_VERSION" == "minor" ]]; then
    NEW_VERSION=$(npm version minor --no-git-tag-version)
elif [[ "$NEW_VERSION" == "major" ]]; then
    NEW_VERSION=$(npm version major --no-git-tag-version)
fi

echo ""
echo -e "${YELLOW}🔨 Building project...${NC}"
npm run build

echo ""
echo -e "${YELLOW}🧪 Running tests...${NC}"
npm test

echo ""
echo -e "${YELLOW}📋 Linting code...${NC}"
npm run lint

echo ""
echo -e "${YELLOW}📦 Publishing to npm...${NC}"
npm publish

echo ""
echo -e "${GREEN}✅ Successfully published version ${NEW_VERSION}!${NC}"
echo ""
echo -e "${YELLOW}📌 Next steps:${NC}"
echo -e "${YELLOW}   1. Create a GitHub release: https://github.com/mcp-spec-architect/spec-architect/releases/new${NC}"
echo -e "${YELLOW}   2. Update documentation: https://docs.spec-architect.io${NC}"
echo ""
