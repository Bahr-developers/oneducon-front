import customAxios from '@/services'
import { afterEach, describe, expect, it, vi } from 'vitest'

const address = 'http://example.invalid/'

afterEach(() => {
	vi.restoreAllMocks()
})

describe('the test setup refuses real network calls', () => {
	it('fails a request through the app axios instance at once', async () => {
		await expect(customAxios.get(address)).rejects.toThrow(
			`network call in a test: mock it (axios ${address})`,
		)
	})

	it('fails fetch at once', async () => {
		await expect(fetch(address)).rejects.toThrow(`network call in a test: mock it (fetch ${address})`)
	})

	it('fails a raw XMLHttpRequest at once', () => {
		const request = new XMLHttpRequest()
		request.open('GET', address)
		expect(() => request.send()).toThrow('network call in a test: mock it (XMLHttpRequest)')
	})

	it('lets a request through when the test supplies the mock', async () => {
		const adapter = customAxios.defaults.adapter
		customAxios.defaults.adapter = async config => ({
			data: 'mocked', status: 200, statusText: 'OK', headers: {}, config,
		})
		vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('mocked'))
		try {
			expect((await customAxios.get(address)).data).toBe('mocked')
			expect(await (await fetch(address)).text()).toBe('mocked')
		} finally {
			customAxios.defaults.adapter = adapter
		}
	})
})
