// Turns a piece of JSON into the rows that WhatsInJSON shows: each part with its
// size, the share it takes of what holds it and its place in the whole file.
type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

export interface Part {
  name: string
  /** Position in a list, from 1. */
  index?: number
  detail: string
  size: string
  /** 0 to 1, of the part that holds it. */
  share: number
  /** 0 to 1, where it starts in the file and how much of it it takes. */
  start: number
  width: number
  parts: Part[]
  values: { name: string; value: string }[]
}

const bytesOf = (value: Json) => new TextEncoder().encode(JSON.stringify(value)).length
const isPart = (value: Json): value is Json[] | { [key: string]: Json } =>
  typeof value === 'object' && value !== null
const count = (total: number, one: string, many: string) => `${total} ${total === 1 ? one : many}`

function formatSize(bytes: number): string {
  return bytes < 1000 ? `${bytes} B` : `${(bytes / 1000).toFixed(1)} KB`
}

function formatValue(value: Json): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no'
  if (typeof value === 'string' && /^\d{4}-\d\d-\d\d(T[\d:]+)?$/.test(value)) {
    return new Date(`${value.includes('T') ? value : `${value}T00:00:00`}Z`).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: value.includes('T') ? 'short' : undefined,
      timeZone: 'UTC',
    })
  }
  return String(value)
}

export function readTree(json: Json): Part {
  const total = bytesOf(json)

  const read = (value: Json[] | { [key: string]: Json }, name: string, offset: number, parent: number, index?: number): Part => {
    const isList = Array.isArray(value)
    const bytes = bytesOf(value)
    const parts: Part[] = []
    const values: Part['values'] = []
    // After the opening bracket.
    let place = offset + 1

    Object.entries(value).forEach(([key, child], position) => {
      if (!isList) place += bytesOf(key) + 1
      if (isPart(child)) {
        const title = !isList ? key : Array.isArray(child) ? `Entry ${position + 1}` : String(child.name ?? `Entry ${position + 1}`)
        parts.push(read(child, title, place, bytes, isList ? position + 1 : undefined))
      } else {
        values.push({ name: isList ? String(position + 1) : key, value: formatValue(child) })
      }
      place += bytesOf(child) + 1
    })

    const size = Object.keys(value).length
    const date = !isList && typeof value.date === 'string' ? `${formatValue(value.date)}, ` : ''
    return {
      name,
      index,
      detail: isList ? count(size, 'entry', 'entries') : `${date}${count(size, 'field', 'fields')}`,
      size: formatSize(bytes),
      share: bytes / parent,
      start: offset / total,
      width: bytes / total,
      parts,
      values,
    }
  }

  return read(json as { [key: string]: Json }, 'Whole file', 0, total)
}
