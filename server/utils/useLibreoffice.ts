import { execFile } from 'node:child_process'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)

let queue: Promise<unknown> = Promise.resolve()
const profile = path.join(os.tmpdir(), `cv-libreoffice-${process.pid}`) // two workers cannot share a profile, the second one waits for its lock

export const useLibreoffice = (): { convert: (docx: Buffer, format: 'pdf' | 'png') => Promise<Buffer> } => {
    const bin = useRuntimeConfig().libreoffice.bin

    function convert(docx: Buffer, format: 'pdf' | 'png'): Promise<Buffer> {
        const task = queue.then(async () => {
            const work = await fs.mkdtemp(path.join(os.tmpdir(), 'cv-pdf-'))
            try {
                const input = path.join(work, 'cv.docx')
                await fs.writeFile(input, docx)
                const filter = format === 'pdf' ? 'pdf:writer_pdf_Export:{"UseTaggedPDF":{"type":"boolean","value":"true"}}' : format
                await run(bin, [
                    `-env:UserInstallation=file://${profile}`,
                    '--headless', '--norestore', '--nologo',
                    '--convert-to', filter, '--outdir', work, input,
                ], { timeout: 90_000, killSignal: 'SIGKILL' })
                return await fs.readFile(path.join(work, `cv.${format}`))
            } catch (error) {
                const stderr = error instanceof Error && 'stderr' in error ? error.stderr : undefined
                throw createError({ status: 500, message: `${format.toUpperCase()} conversion failed: ${stderr ?? (error instanceof Error ? error.message : error)}` })
            } finally {
                await fs.rm(work, { recursive: true, force: true })
            }
        })
        queue = task.catch(() => undefined)
        return task
    }

    return { convert }
}
