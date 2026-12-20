// One-off: moves the name and the employment type out of the brackets into their own fields.
// node deploy/split.ts [target]. Publishes the schema first; does nothing when the name is already filled in.
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { createClient } from '@crumbleerp/clarity'
import { schema } from '../schema/index.ts'

type Text = Record<string, string | undefined>
interface Position { name?: Text, type?: Text, [key: string]: unknown }
interface Content { summary?: { _id: string, title?: Text, name?: Text }, experience: { _id: string, positions?: Position[] }[] }

const DATASET = 'cv'
const [target = 'https://cv.eldanto.ru/content'] = process.argv.slice(2)

function print(line: string): void {
    process.stdout.write(`${line}\n`)
}

async function ask(question: string): Promise<string> {
    process.stdout.write(question)
    const silent = new Writable({ write: (_chunk, _encoding, done) => done() })
    const reader = createInterface({ input: process.stdin, output: silent, terminal: process.stdin.isTTY })
    const answer = await reader.question('')
    reader.close()
    print('')
    return answer.trim()
}

function split(text: Text = {}): { outside: Text, inside?: Text } {
    const parts = Object.entries(text).map(([locale, value]) => {
        const match = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(value ?? '')
        return { locale, outside: match?.[1] ?? value?.trim(), inside: match?.[2] }
    })
    const pick = (key: 'inside' | 'outside'): Text => Object.fromEntries(parts.map((part) => [part.locale, part[key]]))
    return { outside: pick('outside'), inside: parts.some((part) => part.inside) ? pick('inside') : undefined }
}

async function run(): Promise<void> {
    const token = await ask(`Token of ${target} (hidden): `)
    if (!token) throw new Error('The token is empty')
    const client = createClient({ endpoint: target, dataset: DATASET, token, schema })
    const { summary, experience } = await client.fetch<Content>('{ "summary": *[_type == "summary"][0]{ _id, title, name }, "experience": *[_type == "experience"]{ _id, positions } }')
    await client.syncSchema()
    print(`Schema: ${schema.length} types`)
    if (!summary) throw new Error('There is no summary')
    if (Object.values(summary.name ?? {}).some(Boolean)) { print('The name is already filled in, nothing to move'); return }

    const title = split(summary.title)
    if (!title.inside) throw new Error(`No name in brackets: ${JSON.stringify(summary.title)}`)
    print(`Name: ${JSON.stringify(title.inside)}\nPosition: ${JSON.stringify(title.outside)}`)

    // The old title stays: the running site reads it until the update.
    const mutations = [{ patch: { id: summary._id, set: { name: title.inside, position: title.outside } as Record<string, unknown> } }]
    for (const { _id, positions = [] } of experience) {
        const next = positions.map((position) => {
            const { outside, inside } = split(position.name)
            print(`${outside.ru}${inside ? `, type: ${inside.ru}` : ''}`)
            return { ...position, name: outside, ...(inside && { type: inside }) }
        })
        mutations.push({ patch: { id: _id, set: { positions: next } } })
    }

    const response = await fetch(`${target}/api/v1/data/mutate/${DATASET}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mutations }),
    })
    if (!response.ok) throw new Error(`${response.status}: ${(await response.text()).slice(0, 300)}`)
    print(`Documents updated: ${mutations.length}`)
}

run().catch((error: Error) => {
    console.error(error.message)
    process.exitCode = 1
})
