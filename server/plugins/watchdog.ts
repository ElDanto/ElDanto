import { Worker } from 'node:worker_threads'

const PULSE_MS = 1000
const CHECK_MS = 5000
const MISSES = 6
const PATH_BYTES = 512

// A blocked event loop answers nobody and never recovers, and neither the cluster nor Docker restarts a process that is still alive.
// A separate thread watches the pulse of this one and kills the process after 30 seconds of silence: the cluster starts a new one.
const watcher = `
const { workerData: { pulse, path, check, misses } } = require('node:worker_threads')
let last = -1, missed = 0
setInterval(() => {
    const now = Atomics.load(pulse, 0)
    missed = now === last ? missed + 1 : 0
    last = now
    if (missed < misses) return
    require('node:fs').writeSync(2, '[watchdog] the process is stuck, last request: ' + Buffer.from(path).toString().replace(/\\0+$/, '') + '\\n')
    process.kill(process.pid, 'SIGKILL')
}, check)
`

export default defineNitroPlugin((app) => {
    if (import.meta.dev || import.meta.prerender) return
    const pulse = new Int32Array(new SharedArrayBuffer(4))
    const path = new Uint8Array(new SharedArrayBuffer(PATH_BYTES))
    const worker = new Worker(watcher, { eval: true, execArgv: [], workerData: { pulse, path, check: CHECK_MS, misses: MISSES } })
    worker.on('error', (error) => console.error('[watchdog] stopped', error))
    worker.unref()
    setInterval(() => Atomics.add(pulse, 0, 1), PULSE_MS).unref()
    app.hooks.hook('request', (event) => {
        path.fill(0)
        path.set(Buffer.from(event.path.split('?')[0]!).subarray(0, PATH_BYTES))
    })
})
