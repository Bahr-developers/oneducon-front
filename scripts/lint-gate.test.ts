// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const script = fileURLToPath(new URL('./lint-gate.mjs', import.meta.url))
const theirConfig = pathToFileURL(fileURLToPath(new URL('../eslint.config.js', import.meta.url))).href

const gitEnv = {
	...process.env,
	GIT_CONFIG_NOSYSTEM: '1',
	GIT_CONFIG_GLOBAL: '/dev/null',
	GIT_AUTHOR_NAME: 'fixture',
	GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
	GIT_COMMITTER_NAME: 'fixture',
	GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
}

const repos: string[] = []

function git(cwd: string, ...args: string[]) {
	const run = spawnSync('git', args, { cwd, env: gitEnv, encoding: 'utf8' })
	if (run.status !== 0) throw new Error(`git ${args.join(' ')}: ${run.stderr}`)
}

function write(cwd: string, file: string, text: string) {
	mkdirSync(dirname(join(cwd, file)), { recursive: true })
	writeFileSync(join(cwd, file), text)
}

// The fixture lints with the repository's own ESLint config; a planted lint error is a `debugger` statement.
function fixture(change: (cwd: string) => void) {
	const cwd = mkdtempSync(join(tmpdir(), 'lint-gate-'))
	repos.push(cwd)
	git(cwd, 'init', '-q', '-b', 'main')
	write(cwd, 'eslint.config.mjs', `export { default } from '${theirConfig}'\n`)
	write(cwd, 'src/planted.ts', 'debugger\n')
	write(cwd, 'src/gone.ts', 'export const gone = 1\n')
	write(cwd, 'src/modified.ts', 'export const modified = 1\n')
	write(cwd, 'src/moved-from.ts', 'export const moved = "a file long enough for git to see it as renamed"\n')
	write(cwd, 'src/style.css', 'a {}\n')
	git(cwd, 'add', '-A')
	git(cwd, 'commit', '-q', '-m', 'main')
	git(cwd, 'update-ref', 'refs/remotes/origin/main', 'HEAD')
	git(cwd, 'checkout', '-q', '-b', 'ummon/fixture')
	change(cwd)
	git(cwd, 'add', '-A')
	git(cwd, 'commit', '-q', '--allow-empty', '-m', 'branch')
	return cwd
}

function lintGate(cwd: string) {
	return spawnSync(process.execPath, [script], { cwd, env: gitEnv, encoding: 'utf8' })
}

afterEach(() => {
	for (const repo of repos.splice(0)) rmSync(repo, { recursive: true, force: true })
})

describe('lint:gate', () => {
	it('lints exactly the .ts and .tsx files the branch added, changed or renamed', () => {
		const cwd = fixture(repo => {
			write(repo, 'src/modified.ts', 'export const modified = 2\n')
			write(repo, 'src/added.tsx', 'export const added = 1\n')
			write(repo, 'src/notes.js', 'debugger\n')
			write(repo, 'src/style.css', 'b {}\n')
			git(repo, 'mv', 'src/moved-from.ts', 'src/moved-to.ts')
			git(repo, 'rm', '-q', 'src/gone.ts')
		})

		const run = lintGate(cwd)

		expect(run.stderr).toBe('')
		const named = run.stdout.match(/^lint:gate: eslint (.*)$/m)?.[1].split(' ').sort()
		expect(named).toEqual(['src/added.tsx', 'src/modified.ts', 'src/moved-to.ts'])
		expect(run.status).toBe(0)
	}, 30_000)

	it('fails when a changed file has a lint error', () => {
		const cwd = fixture(repo => write(repo, 'src/modified.ts', 'debugger\n'))

		const run = lintGate(cwd)

		expect(run.stdout).toContain('no-debugger')
		expect(run.status).toBe(1)
	}, 30_000)

	it('passes and lints nothing when no .ts or .tsx file changed', () => {
		const cwd = fixture(repo => write(repo, 'src/style.css', 'b {}\n'))

		const run = lintGate(cwd)

		expect(run.stdout).toContain('lint:gate: no changed .ts or .tsx file')
		expect(run.stdout).not.toContain('lint:gate: eslint')
		expect(run.status).toBe(0)
	}, 30_000)
})
