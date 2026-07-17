# Project Guidelines

## OpenSpec Workflow

All development work must start with OpenSpec proposals before implementation:

1. **Always use `/opsx:propose`** before starting any feature, fix, or refactor
2. Create complete proposal artifacts (proposal.md, design.md, specs/, tasks.md)
3. Review and align on the proposal before running `/opsx:apply`
4. Archive completed changes with `/opsx:archive`

This ensures human-AI alignment on requirements before code is written.

## Test-Driven Development (TDD)

Follow TDD for all coding tasks:

1. **Write tests first** - Define expected behavior through tests before implementation
2. **Red → Green → Refactor** - Write failing test, make it pass, then refactor
3. Test coverage is required for new features and bug fixes
4. Run tests before committing code

## Scripts Over Skills

Prefer creating executable scripts for reliable repeatability:

- **Scripts are explicit** - No ambiguity in what gets executed
- **Scripts are versionable** - Track changes in git
- **Scripts are reproducible** - Same result every time
- **Scripts are shareable** - Team members can run the same commands

When creating automation:
- Create npm scripts in `package.json` or standalone script files
- Document script usage in README
- Avoid relying on Claude Code skills for critical workflows that need consistency
- Skills are good for one-off tasks, scripts are better for repeated operations

## Development Stack

- **Language**: TypeScript
- **Runtime**: Node.js 20.19.0+
- **Package Manager**: npm (pnpm available for dependencies that require it)
- **Spec Framework**: OpenSpec
- **AI Tool**: Claude Code
