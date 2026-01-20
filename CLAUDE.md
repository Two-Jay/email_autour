# CLAUDE.md - AI Assistant Guide for email_autour

## Project Overview

**email_autour** is a JavaScript/Node.js project (name translates from French as "email around" or "about email"). This repository is currently in its initial setup phase with foundational configuration in place.

### Current State
- **Status**: Newly initialized repository
- **Branch**: `claude/claude-md-mkmq9ksctjbk38nl-TPs7x`
- **Existing Files**: `.gitignore` only
- **Development Stage**: Pre-implementation (ready for initial development)

## Repository Structure

### Current Structure
```
email_autour/
├── .git/                 # Git metadata
├── .gitignore           # Comprehensive ignore patterns for Node.js projects
└── CLAUDE.md            # This file
```

### Expected Future Structure
Based on the .gitignore configuration, the project is prepared to support:
```
email_autour/
├── node_modules/        # Dependencies (git-ignored)
├── src/                 # Source code (to be created)
├── dist/                # Build output (git-ignored)
├── coverage/            # Test coverage reports (git-ignored)
├── logs/                # Application logs (git-ignored)
├── .env.example         # Environment variable template
├── .gitignore           # Git ignore rules
├── package.json         # Project metadata and dependencies
├── README.md            # Project documentation
└── CLAUDE.md            # AI assistant guide
```

## Technology Stack

### Confirmed Technologies
- **Runtime**: Node.js (version TBD)
- **Language**: JavaScript (TypeScript support configured via .gitignore)

### Supported Frameworks (Based on .gitignore)
The repository is configured to support multiple modern JavaScript frameworks:

- **Meta-frameworks**: Next.js, Nuxt.js, Gatsby, SvelteKit
- **Documentation**: VuePress, Docusaurus, VitePress
- **Build Tools**: Webpack, Vite, Parcel, Snowpack
- **Package Managers**: npm, Yarn (including v3 with PnP), pnpm

### Development Tools Support
- **Testing**: Istanbul, nyc coverage tools
- **Linting**: ESLint, Stylelint
- **Type Checking**: TypeScript
- **Deployment**: Serverless Framework, Firebase
- **Legacy Support**: Bower, Grunt (patterns present but likely not active)

## Environment Configuration

### Environment Variables
- `.env` files are git-ignored for security
- `.env.example` should be committed as a template
- All sensitive data (API keys, secrets) must use environment variables

### Pattern
```bash
# .env (git-ignored)
DATABASE_URL=postgresql://localhost:5432/mydb
API_KEY=secret_key_here

# .env.example (committed)
DATABASE_URL=postgresql://localhost:5432/mydb
API_KEY=your_api_key_here
```

## Development Workflows

### Git Workflow

#### Branch Strategy
- **Development Branch**: `claude/claude-md-mkmq9ksctjbk38nl-TPs7x`
- **Main Branch**: `master` (or `main`)
- All AI assistant work should be done on the designated Claude branch

#### Commit Guidelines
- Use clear, descriptive commit messages
- Follow conventional commits format when possible:
  ```
  feat: add new feature
  fix: resolve bug
  docs: update documentation
  refactor: restructure code
  test: add or update tests
  chore: maintenance tasks
  ```

#### Push Protocol
```bash
# Always use the -u flag for initial push
git push -u origin claude/claude-md-mkmq9ksctjbk38nl-TPs7x

# Branch naming MUST start with 'claude/' and match session ID
# Otherwise push will fail with 403 HTTP error

# For network failures: retry up to 4 times with exponential backoff
# (2s, 4s, 8s, 16s intervals)
```

### Code Quality Standards

#### Testing
- Write tests for all new features
- Maintain or improve code coverage
- Run tests before committing:
  ```bash
  npm test
  npm run test:coverage
  ```

#### Linting
- ESLint for JavaScript/TypeScript code quality
- Stylelint for CSS/styling conventions
- Fix linting errors before committing:
  ```bash
  npm run lint
  npm run lint:fix
  ```

#### Type Safety
- If using TypeScript, ensure strict type checking
- No `any` types without justification
- Proper interface/type definitions for all public APIs

## AI Assistant Guidelines

### Pre-Implementation Checklist

Before making changes, always:

1. **Read Before Writing**
   - Never propose changes to code you haven't read
   - Use Read tool to examine existing files first
   - Understand context before suggesting modifications

2. **Explore the Codebase**
   - Use Task tool with `subagent_type=Explore` for understanding structure
   - Don't assume patterns - verify them
   - Check for existing implementations before creating new ones

3. **Plan Complex Tasks**
   - Use TodoWrite tool for multi-step tasks
   - Break down complex features into manageable pieces
   - Update todo status in real-time

4. **Ask When Uncertain**
   - Use AskUserQuestion tool for clarification
   - Validate assumptions about technology choices
   - Confirm architectural decisions

### Code Modification Principles

#### Minimize Changes
- Only modify what's necessary for the task
- Avoid "improving" code beyond the request
- Don't refactor surrounding code unless explicitly asked
- Keep solutions simple and focused

#### Security First
- Check for OWASP Top 10 vulnerabilities:
  - Command injection
  - XSS (Cross-Site Scripting)
  - SQL injection
  - Insecure authentication
  - Sensitive data exposure
- Validate all user inputs
- Sanitize outputs appropriately
- Use parameterized queries for database operations

#### Avoid Over-Engineering
- Don't add features not requested
- No premature abstractions (avoid creating utilities for one-time use)
- Don't design for hypothetical future requirements
- Trust internal code and framework guarantees
- Only validate at system boundaries (user input, external APIs)

#### Documentation Standards
- Only add comments where logic isn't self-evident
- Don't add docstrings to unchanged code
- Update existing documentation when changing functionality
- Keep README.md accurate and up-to-date

### Tool Usage Best Practices

#### Parallel Operations
When operations are independent, execute them in parallel:
```
# Good: Multiple reads in one call
Read file1.js, file2.js, file3.js (in single message)

# Good: Independent git operations
git status && git diff (in parallel)
```

#### Sequential Operations
When operations depend on each other, execute sequentially:
```bash
# Good: Dependent operations
git add . && git commit -m "message" && git push

# Good: File must exist before reading
Write file.js THEN Read file.js
```

#### Prefer Specialized Tools
- **Read** for reading files (not `cat`/`head`/`tail`)
- **Edit** for modifying files (not `sed`/`awk`)
- **Write** for creating files (not `echo >` or `cat <<EOF`)
- **Glob** for finding files (not `find`/`ls`)
- **Grep** for searching content (not `grep`/`rg`)
- **Bash** only for actual terminal operations (git, npm, docker, etc.)

## Project-Specific Conventions

### File Organization (To Be Established)

When creating the initial project structure, consider:

1. **Source Directory**
   - Use `src/` for application source code
   - Separate concerns (routes, components, utils, services)

2. **Configuration Files**
   - Keep all config files in root directory
   - Use dedicated config directory if needed (`config/`)

3. **Tests**
   - Co-locate tests with source (`*.test.js` or `*.spec.js`)
   - OR use dedicated `tests/` or `__tests__/` directory

4. **Documentation**
   - README.md for project overview
   - docs/ directory for detailed documentation
   - API documentation alongside code or in docs/api

### Naming Conventions (To Be Established)

Recommended conventions for consistency:

- **Files**: kebab-case (`user-service.js`)
- **Directories**: kebab-case (`email-handlers/`)
- **Variables/Functions**: camelCase (`getUserEmail`)
- **Classes**: PascalCase (`EmailService`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_RETRY_COUNT`)

### Code Style (To Be Configured)

Will be enforced via ESLint/Prettier once configured.

## Common Tasks Reference

### Initial Project Setup
```bash
# Initialize package.json
npm init -y

# Install dependencies
npm install <package-names>

# Install dev dependencies
npm install -D <package-names>

# Set up TypeScript (if needed)
npm install -D typescript @types/node
npx tsc --init
```

### Development Workflow
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm test

# Run linting
npm run lint

# Build for production
npm run build
```

### Git Operations
```bash
# Check status
git status

# Stage changes
git add .

# Commit changes
git commit -m "descriptive message"

# Push to remote (with retry on network failure)
git push -u origin claude/claude-md-mkmq9ksctjbk38nl-TPs7x
```

## Dependencies Management

### Best Practices
- Keep dependencies up-to-date but test before upgrading
- Avoid unnecessary dependencies (prefer standard library when possible)
- Pin major versions to prevent breaking changes
- Audit dependencies for security vulnerabilities:
  ```bash
  npm audit
  npm audit fix
  ```

### Package Manager
- Choose ONE package manager (npm, Yarn, or pnpm)
- Commit lock files (`package-lock.json`, `yarn.lock`, or `pnpm-lock.yaml`)
- Never mix package managers in the same project

## Testing Strategy

### Testing Pyramid
1. **Unit Tests**: Test individual functions and modules
2. **Integration Tests**: Test component interactions
3. **End-to-End Tests**: Test complete user workflows

### Coverage Goals
- Aim for >80% code coverage
- 100% coverage for critical business logic
- Focus on meaningful tests, not just coverage metrics

### Test Files
- Place tests near source code or in `__tests__` directories
- Name: `*.test.js`, `*.spec.js`, or in `__tests__/` folder
- Use descriptive test names that explain the scenario

## Build and Deployment

### Build Process (To Be Configured)
```bash
# Development build
npm run build:dev

# Production build
npm run build

# Clean build artifacts
npm run clean
```

### Deployment Targets
Based on .gitignore, the project supports:
- **Serverless**: AWS Lambda, Azure Functions, etc.
- **Firebase**: Static hosting or cloud functions
- **Static Site**: Next.js, Gatsby, or similar SSG output
- **Traditional**: Node.js application server

## Security Considerations

### Critical Rules
1. **Never commit secrets**: API keys, passwords, tokens must use env variables
2. **Validate all inputs**: Especially user-provided data
3. **Sanitize outputs**: Prevent XSS attacks
4. **Use HTTPS**: For all external API calls
5. **Keep dependencies updated**: Regularly audit and update packages
6. **Implement rate limiting**: For API endpoints
7. **Use security headers**: CORS, CSP, etc.

### Environment Variables
- Store secrets in `.env` (git-ignored)
- Provide `.env.example` with dummy values
- Never log sensitive information
- Use different secrets for dev/staging/production

## Troubleshooting

### Common Issues

**Git Push Fails with 403**
- Ensure branch name starts with `claude/` and matches session ID
- Branch: `claude/claude-md-mkmq9ksctjbk38nl-TPs7x`

**Network Errors During Git Operations**
- Retry up to 4 times with exponential backoff (2s, 4s, 8s, 16s)
- Check network connectivity

**Dependency Installation Fails**
- Clear cache: `npm cache clean --force`
- Delete `node_modules` and reinstall
- Check Node.js version compatibility

**Build Failures**
- Check for TypeScript errors: `npx tsc --noEmit`
- Verify all dependencies are installed
- Clear build cache and rebuild

## Updates and Maintenance

### Keeping This Document Current

This CLAUDE.md should be updated when:
- Project structure changes significantly
- New frameworks or tools are adopted
- Coding conventions are established or modified
- Deployment processes change
- New team conventions are agreed upon

### Version History
- **2026-01-20**: Initial version created for newly initialized repository

---

## Quick Reference

### For AI Assistants: Essential Commands

```bash
# Before starting work
git status                                              # Check current state
git fetch origin claude/claude-md-mkmq9ksctjbk38nl-TPs7x # Get latest changes

# During development
npm install                                             # Install dependencies
npm run dev                                             # Start dev server
npm test                                                # Run tests
npm run lint                                            # Check code quality

# After completing work
git add .                                               # Stage changes
git commit -m "feat: descriptive message"               # Commit with clear message
git push -u origin claude/claude-md-mkmq9ksctjbk38nl-TPs7x # Push to branch
```

### Tool Usage Priority
1. Read existing code first (Read tool)
2. Plan complex tasks (TodoWrite tool)
3. Ask when uncertain (AskUserQuestion tool)
4. Use specialized tools over bash commands
5. Execute independent operations in parallel

### Remember
- **Read before writing** - always understand existing code first
- **Security first** - check for vulnerabilities in all changes
- **Minimize changes** - only modify what's necessary
- **Test thoroughly** - ensure all tests pass before pushing
- **Document clearly** - update docs when changing functionality

---

**Last Updated**: 2026-01-20
**Repository**: email_autour
**Branch**: claude/claude-md-mkmq9ksctjbk38nl-TPs7x
