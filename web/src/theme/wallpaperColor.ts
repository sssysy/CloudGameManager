import {
  QuantizerCelebi,
  Score,
  argbFromHex,
  argbFromRgb,
  hexFromArgb,
} from '@material/material-color-utilities'

const FALLBACK_SEED = '#68707A'

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = (err) => {
      URL.revokeObjectURL(url)
      reject(err)
    }
    img.src = url
  })
}

/**
 * Extract the most harmonious Material You seed color from an image Blob
 * using Google's official QuantizerCelebi + Score algorithm offline.
 */
export async function extractSeedColorFromBlob(blob: Blob): Promise<string> {
  try {
    const img = await loadImageFromBlob(blob)
    const maxDim = 96
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
    const width = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale))
    const height = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return FALLBACK_SEED

    ctx.drawImage(img, 0, 0, width, height)
    const { data } = ctx.getImageData(0, 0, width, height)
    const pixels: number[] = []
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200) continue
      pixels.push(argbFromRgb(data[i], data[i + 1], data[i + 2]))
    }
    if (pixels.length === 0) return FALLBACK_SEED

    const quantized = QuantizerCelebi.quantize(pixels, 128)
    const ranked = Score.score(quantized, {
      desired: 4,
      fallbackColorARGB: argbFromHex(FALLBACK_SEED),
      filter: true,
    })
    return ranked.length > 0 ? hexFromArgb(ranked[0]).toUpperCase() : FALLBACK_SEED
  } catch {
    return FALLBACK_SEED
  }
}
