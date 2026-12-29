import { execFileSync, spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const changed = execFileSync(
	'git',
	['diff', '-z', '--name-only', '--diff-filter=ACMR', 'origin/main...HEAD', '--', '*.ts', '*.tsx'],
	{ encoding: 'utf8' },
)
	.split('\0')
	.filter(Boolean)

if (changed.length === 0) {
	console.log('lint:gate: no changed .ts or .tsx file')
	process.exit(0)
}

console.log(`lint:gate: eslint ${changed.join(' ')}`)

const require = createRequire(import.meta.url)
const eslintPackage = require.resolve('eslint/package.json')
const eslint = join(dirname(eslintPackage), require(eslintPackage).bin.eslint)

// eslint.config.js sets the type-aware prefer-optional-chain without type information, which crashes
// ESLint on every .ts file; the rule is only a warning, so turning it off changes no exit code.
const run = spawnSync(
	process.execPath,
	[eslint, '--rule', '@typescript-eslint/prefer-optional-chain: off', '--', ...changed],
	{ stdio: 'inherit' },
)
process.exit(run.status ?? 1)
