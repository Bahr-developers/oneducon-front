import '@testing-library/jest-dom'
import axios from 'axios'

// A test that needs a response mocks it: vi.mock, vi.spyOn, vi.stubGlobal or its own axios adapter.
const networkCall = (detail: string) => new Error(`network call in a test: mock it (${detail})`)

axios.defaults.adapter = config => Promise.reject(networkCall(`axios ${axios.getUri(config)}`))

globalThis.fetch = input =>
	Promise.reject(networkCall(`fetch ${input instanceof Request ? input.url : String(input)}`))

if (typeof XMLHttpRequest !== 'undefined') {
	XMLHttpRequest.prototype.send = () => {
		throw networkCall('XMLHttpRequest')
	}
}
