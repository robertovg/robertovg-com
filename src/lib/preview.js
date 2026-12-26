import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

/** Tiny version of an image (20px wide) as CSS, shown blurred until the real one loads. */
export async function previewStyle(file) {
  const preview = await sharp(await readFile(file))
    .resize(20)
    .webp({ quality: 50 })
    .toBuffer()
  return `--preview: url(data:image/webp;base64,${preview.toString('base64')})`
}
