// Publishes the schema and copies the local CMS to another one: node deploy/transfer.ts [target] [source]
// Nothing in the target is overwritten: existing documents stay as they are, so a second run is safe.
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { createClient } from '@crumbleerp/clarity'
import { schema } from '../schema/index.ts'

interface Document { _id: string, _type: string, [key: string]: unknown }
interface Asset { _id: string, url: string, size: number, originalFilename: string, mimeType: string }

const DATASET = 'cv'
// Fields the CMS fills in itself.
const SYSTEM = ['_createdAt', '_updatedAt', '_deletedAt', '_publishedAt', '_isRevision', '_revisionOf', '_originalId', '_rev', '_status']
const DOCUMENTS = '*[!(_type in ["sanity.imageAsset", "sanity.fileAsset", "_clarity.file"])]'
const ASSETS = '*[_type in ["sanity.imageAsset", "sanity.fileAsset"]]{ _id, url, size, originalFilename, mimeType }'

const [target = 'https://cv.eldanto.ru/content', source = 'http://localhost:3001/content'] = process.argv.slice(2)

function print(line: string): void {
    process.stdout.write(`${line}\n`)
}

async function ask(question: string): Promise<string> {
    process.stdout.write(question)
    const silent = new Writable({ write: (_chunk, _encoding, done) => done() })
    const reader = createInterface({ input: process.stdin, output: silent, terminal: process.stdin.isTTY })
    const answer = await reader.question('')
    reader.close()
    process.stdout.write('\n')
    return answer.trim()
}

async function post<T>(path: string, token: string, body: FormData | string): Promise<T> {
    const response = await fetch(target + path, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, ...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : {}) },
        body,
    })
    if (!response.ok) throw new Error(`${path} ${response.status}: ${(await response.text()).slice(0, 300)}`)
    return await response.json() as T
}

async function run(): Promise<void> {
    const local = createClient({ endpoint: source, dataset: DATASET })
    const [documents, assets] = await Promise.all([local.fetch<Document[]>(DOCUMENTS), local.fetch<Asset[]>(ASSETS)])
    if (!documents.length) throw new Error(`No documents in ${source}`)
    print(`${source} -> ${target}: ${documents.length} documents`)

    const token = await ask('Token of the target CMS (hidden): ')
    if (!token) throw new Error('The token is empty')
    const remote = createClient({ endpoint: target, dataset: DATASET, token, schema })

    const known = new Set(documents.map((item) => item._id))
    const [present, uploaded] = await Promise.all([remote.fetch<Document[]>(DOCUMENTS), remote.fetch<Asset[]>(ASSETS)])
    const foreign = present.filter((item) => !known.has(item._id))
    if (foreign.length) throw new Error(`The target has ${foreign.length} documents of its own, copying would mix them: ${foreign.slice(0, 5).map((item) => item._type).join(', ')}`)

    await remote.syncSchema()
    print(`Schema: ${schema.length} types`)

    let content = JSON.stringify(documents.map((item) => Object.fromEntries(Object.entries(item).filter(([key]) => !SYSTEM.includes(key)))))
    for (const asset of assets.filter((item) => content.includes(JSON.stringify(item._id)))) {
        let id = uploaded.find((item) => item.originalFilename === asset.originalFilename && item.size === asset.size)?._id
        if (!id) {
            const file = await fetch(asset.url)
            if (!file.ok) throw new Error(`${asset.url} ${file.status}`)
            const form = new FormData()
            form.append('file', new Blob([await file.arrayBuffer()], { type: asset.mimeType }), asset.originalFilename)
            const { files } = await post<{ files: { assetId: string, url: string }[] }>(`/api/upload?dataset=${DATASET}`, token, form)
            id = files[0]!.assetId
            const check = await fetch(files[0]!.url)
            await check.body?.cancel()
            print(`File: ${asset.originalFilename}, ${files[0]!.url} ${check.status}`)
        }
        content = content.replaceAll(JSON.stringify(asset._id), JSON.stringify(id))
    }

    const mutations = (JSON.parse(content) as Document[]).map((item) => ({ createIfNotExists: item }))
    const { results } = await post<{ results: { operation: string }[] }>(`/api/v1/data/mutate/${DATASET}`, token, JSON.stringify({ mutations }))
    const created = results.filter((item) => item.operation === 'create').length
    print(`Documents: ${created} created, ${results.length - created} already there`)
}

run().catch((error: Error) => {
    console.error(error.message)
    process.exitCode = 1
})
