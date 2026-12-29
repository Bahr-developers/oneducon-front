// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { load } from 'js-yaml'
import { describe, expect, it } from 'vitest'

type Step = { name?: string; uses?: string; run?: string; with?: Record<string, unknown> }
type Workflow = {
	on: {
		pull_request?: { branches?: string[] }
		push?: { branches?: string[]; 'branches-ignore'?: string[] }
	}
	jobs: Record<string, { steps: Step[] }>
}

const raw = readFileSync(fileURLToPath(new URL('../.github/workflows/test.yml', import.meta.url)), 'utf8')
const workflow = load(raw) as Workflow
const steps = Object.values(workflow.jobs).flatMap(job => job.steps)

function everyString(value: unknown): string[] {
	if (typeof value === 'string') return [value]
	if (Array.isArray(value)) return value.flatMap(everyString)
	if (value && typeof value === 'object')
		return Object.entries(value).flatMap(([key, inner]) => [key, ...everyString(inner)])
	return []
}

describe('.github/workflows/test.yml', () => {
	it('runs on pull requests to main and on pushes to every branch but main', () => {
		expect(Object.keys(workflow.on).sort()).toEqual(['pull_request', 'push'])
		expect(workflow.on.pull_request?.branches).toEqual(['main'])
		expect(workflow.on.push?.branches).toBeUndefined()
		expect(workflow.on.push?.['branches-ignore']).toEqual(['main'])
	})

	it('checks out the whole history and sets up Node 20', () => {
		const checkout = steps.find(step => step.uses?.startsWith('actions/checkout@'))
		expect(checkout?.with?.['fetch-depth']).toBe(0)
		const node = steps.find(step => step.uses?.startsWith('actions/setup-node@'))
		expect(String(node?.with?.['node-version'])).toBe('20')
	})

	it('installs from the lock file, lints the changed files, builds and tests, in that order', () => {
		expect(steps.filter(step => step.run).map(step => step.run?.trim())).toEqual([
			'npm ci',
			'npm run lint:gate',
			'npm run build',
			'npm test -- --run',
		])
	})

	it('reads no secret and has no deploy, SSH or copy step anywhere in the file', () => {
		const forbidden = /secrets\.|\bssh\b|\bscp\b|appleboy\/|deploy|pm2/i
		expect(everyString(workflow).filter(text => forbidden.test(text))).toEqual([])
		expect(raw).not.toMatch(forbidden)
	})
})
