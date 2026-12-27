import { readFileSync } from 'node:fs'
import { volumeSchema, type Volume } from '../shared/volume.ts'

export function loadVolumes(file: string | URL): Volume[] {
  return volumeSchema.array().parse(JSON.parse(readFileSync(file, 'utf8')))
}
