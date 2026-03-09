/**
 * Tool processors: PDF compression, PDF merge, image compression.
 * All processing runs 100% in the browser – no server upload.
 */

import { compressPdfClient } from 'pdfpressor-client'
import PDFMerger from 'pdf-merger-js/browser'
import imageCompression from 'browser-image-compression'
import JSZip from 'jszip'

const MAX_FILE_SIZE_MB = 100
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Compress a single PDF file.
 * @param {File} file - PDF file
 * @param {(progress: number) => void} onProgress - 0-100
 * @returns {{ blob: Blob, filename: string, stats: { original: string, compressed: string, percent: number } }}
 */
export async function compressPdf(file, onProgress) {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`File too large. Max ${MAX_FILE_SIZE_MB} MB.`)
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const outputName = file.name.replace(/\.pdf$/i, '_compressed.pdf') || 'compressed.pdf'

  const { compressFile } = await compressPdfClient(
    bytes,
    outputName,
    150,  // DPI – balanced
    0.7,  // JPEG quality
    {
      progressCallback: ({ current, total }) => {
        if (total > 0) onProgress?.(Math.round((current / total) * 100))
      },
    }
  )

  return {
    blob: compressFile.blob,
    filename: compressFile.stats.outputName,
    stats: {
      original: formatBytes(compressFile.stats.originalSize),
      compressed: formatBytes(compressFile.stats.compressedSize),
      percent: Math.round(compressFile.stats.reduction),
    },
  }
}

/**
 * Merge multiple PDF files into one.
 * @param {File[]} files - PDF files in order
 * @param {(progress: number) => void} onProgress - 0-100 (estimated)
 * @returns {{ blob: Blob, filename: string }}
 */
export async function mergePdfs(files, onProgress) {
  if (files.length === 0) throw new Error('No files selected.')
  for (const f of files) {
    if (f.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(`File "${f.name}" too large. Max ${MAX_FILE_SIZE_MB} MB.`)
    }
  }

  const merger = new PDFMerger()
  const total = files.length
  let done = 0

  for (const file of files) {
    await merger.add(file)
    done++
    onProgress?.(Math.round((done / total) * 100))
  }

  const blob = await merger.saveAsBlob()
  const baseName = files[0]?.name?.replace(/\.pdf$/i, '') || 'merged'
  const filename = `${baseName}_merged.pdf`

  return { blob, filename }
}

/**
 * Compress multiple images.
 * @param {File[]} files - Image files (PNG, JPG, WebP)
 * @param {(progress: number) => void} onProgress - 0-100
 * @returns {{ blob: Blob, filename: string, stats: { original: string, compressed: string, percent: number } }}
 */
export async function compressImages(files, onProgress) {
  if (files.length === 0) throw new Error('No files selected.')
  let totalOriginal = 0
  let totalCompressed = 0
  const total = files.length
  let done = 0

  const compressedFiles = []
  for (const file of files) {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(`File "${file.name}" too large. Max ${MAX_FILE_SIZE_MB} MB.`)
    }
    totalOriginal += file.size

    const compressed = await imageCompression(file, {
      maxSizeMB: 2,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      onProgress: (p) => {
        const overall = (done / total) * 100 + (p / 100) * (100 / total)
        onProgress?.(Math.round(overall))
      },
    })
    totalCompressed += compressed.size
    compressedFiles.push(compressed)
    done++
    onProgress?.(Math.round((done / total) * 100))
  }

  const percent = totalOriginal > 0
    ? Math.round(((totalOriginal - totalCompressed) / totalOriginal) * 100)
    : 0

  if (compressedFiles.length === 1) {
    return {
      blob: compressedFiles[0],
      filename: compressedFiles[0].name.replace(/(\.[^.]+)$/, '_compressed$1'),
      stats: {
        original: formatBytes(totalOriginal),
        compressed: formatBytes(totalCompressed),
        percent,
      },
    }
  }

  const zip = new JSZip()
  compressedFiles.forEach((f, i) => {
    const name = f.name.replace(/(\.[^.]+)$/, '_compressed$1') || `image_${i + 1}.jpg`
    zip.file(name, f)
  })
  const zipBlob = await zip.generateAsync({ type: 'blob' }, (meta) => {
    onProgress?.(Math.round(meta.percent))
  })

  return {
    blob: zipBlob,
    filename: 'compressed_images.zip',
    stats: {
      original: formatBytes(totalOriginal),
      compressed: formatBytes(totalCompressed),
      percent,
    },
  }
}
