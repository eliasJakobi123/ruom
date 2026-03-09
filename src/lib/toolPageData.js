/**
 * Tool pages: title, upload copy, benefits, FAQs, SEO.
 * All copy in English, human-written.
 */

const SITE_URL = 'https://ruom.app'

export const TOOL_PAGES = {
  'pdf-compressor': {
    slug: 'pdf-compressor',
    title: 'PDF Compressor',
    h1: 'PDF Compressor – Free Online Tool',
    metaTitle: 'PDF Compressor – Free, Fast & Online | Ruom Tools',
    metaDescription: 'Compress PDFs online for free. No signup needed. Reduce file size without losing quality. Perfect for email and client delivery.',
    canonicalPath: '/tools/pdf-compressor',
    tagline: 'Shrink your PDFs. Keep the quality.',
    icon: 'FileDown',
    uploadTitle: 'Drop your PDF here',
    uploadHint: 'or click to browse. Up to 100 MB.',
    resultTitle: 'Done. Your PDF is smaller now.',
    resultHint: 'Download below or try another one.',
    benefits: [
      { icon: 'Gift', title: 'Free. No strings.', description: "No signup, no watermarks, no limits. Just drag, drop and download." },
      { icon: 'Sliders', title: 'You pick the quality', description: 'Balanced for email-friendly size. Maximum for zero visible change. Your call.' },
      { icon: 'ShieldCheck', title: 'Private by default', description: 'Everything runs securely. Files are wiped automatically after one hour.' },
    ],
    howItWorks: [
      { step: 1, title: 'Upload your PDF', text: 'Drag and drop your PDF file or click to browse. Up to 100 MB.' },
      { step: 2, title: 'Compress instantly', text: 'We reduce the file size while keeping quality. Processing runs 100% in your browser.' },
      { step: 3, title: 'Download or share', text: 'Download your compressed PDF or share it beautifully with Ruom.' },
    ],
    whyItMatters: 'Large PDF files slow down emails, bounce from inbox limits, and make client deliveries frustrating. Compressed PDFs send faster, open quicker, and look just as good. Whether you\'re sharing proposals, portfolios, or reports – a smaller file means a smoother experience for everyone.',
    faqs: [
      { q: 'How to compress PDF without losing quality?', a: 'Use our balanced setting – most people can\'t tell the difference. For zero visible change, we rasterize at high DPI and recompress. Your text stays sharp.' },
      { q: 'Is this really free?', a: 'Yes. No signup. No hidden limits. Compress as many PDFs as you want.' },
      { q: 'Are my files safe?', a: 'Yes. Files are processed 100% in your browser and deleted automatically after 1 hour. Nobody sees them.' },
      { q: 'What\'s the max file size?', a: 'Up to 100 MB per file. Free. Always.' },
      { q: 'Can I compress PDF for email?', a: 'Yes. Compressed PDFs are ideal for email – typically 50–80% smaller. Stay under attachment limits easily.' },
      { q: 'What is Ruom?', a: 'Ruom lets you share your work in one beautiful link. No attachments, no accounts for the viewer. Just one link and everything is inside.', isRuom: true },
    ],
  },
  'merge-pdf': {
    slug: 'merge-pdf',
    title: 'Merge PDF',
    h1: 'Merge PDF – Free Online Tool',
    metaTitle: 'Merge PDF – Combine Files Free Online | Ruom Tools',
    metaDescription: 'Merge multiple PDFs into one online for free. No signup. Combine files in any order. Secure and private – processed in your browser.',
    canonicalPath: '/tools/merge-pdf',
    tagline: 'Combine multiple PDFs into one.',
    icon: 'FilePlus2',
    uploadTitle: 'Drop your PDFs here',
    uploadHint: 'or click to browse. We\'ll combine them in order.',
    resultTitle: 'Merged. One file, ready to go.',
    resultHint: 'Download below or start again.',
    benefits: [
      { icon: 'Zap', title: 'Done in seconds', description: 'Add your files, hit merge. One file comes out. That\'s it.' },
      { icon: 'ArrowUpDown', title: 'Drag to reorder', description: 'Not happy with the order? Just drag the files around before merging.' },
      { icon: 'ShieldCheck', title: 'Secure and gone', description: 'Files are handled securely and removed after one hour. We don\'t keep copies.' },
    ],
    howItWorks: [
      { step: 1, title: 'Upload your PDFs', text: 'Drag and drop multiple PDF files or click to browse. We\'ll combine them in the order you add them.' },
      { step: 2, title: 'Merge in seconds', text: 'One click merges all files into a single PDF. Processing runs 100% in your browser.' },
      { step: 3, title: 'Download or share', text: 'Download your merged PDF or share it beautifully with Ruom.' },
    ],
    whyItMatters: 'Scattered PDFs are a hassle – proposals split across files, reports in pieces, contracts that need one document. Merging PDFs into one file keeps everything organized. One link to share. One file to download. No more "see attachment 1, 2, 3."',
    faqs: [
      { q: 'How to merge PDF files online free?', a: 'Upload your PDFs, drag to reorder if needed, and click merge. No signup. No limits. The combined file downloads instantly.' },
      { q: 'Can I change the page order?', a: 'Yes. Reorder the files before merging. The sequence you set is the sequence in the final PDF.' },
      { q: 'Are my files safe?', a: 'Yes. Processed 100% in your browser and deleted automatically after 1 hour.' },
      { q: 'What\'s the max file size?', a: '100 MB per file. Add as many files as you need.' },
      { q: 'Can I merge PDFs without losing quality?', a: 'Yes. We merge the original pages – no recompression. Quality stays exactly as in your source files.' },
      { q: 'What is Ruom?', a: 'Ruom lets you share your work in one beautiful link. No attachments, no accounts for the viewer. Just one link and everything is inside.', isRuom: true },
    ],
  },
  'compress-images': {
    slug: 'compress-images',
    title: 'Image Compressor',
    h1: 'Image Compressor – Free Online Tool',
    metaTitle: 'Image Compressor – Free, Fast & Online | Ruom Tools',
    metaDescription: 'Compress images online for free. No signup. Reduce file size without losing quality. PNG, JPG, WebP. Perfect for designers and freelancers.',
    canonicalPath: '/tools/compress-images',
    tagline: 'Smaller files. Same quality.',
    icon: 'ImageDown',
    heroTitle: 'Image Compressor',
    heroTagline: 'Smaller files. Same quality.',
    uploadTitle: 'Drop your images here',
    uploadHint: 'PNG, JPG or WebP. Up to 100 MB.',
    resultTitle: 'Done. Your images are ready.',
    resultHint: 'Download below or try another.',
    resultSavings: { original: '4.2 MB', compressed: '0.8 MB', percent: 81 },
    benefits: [
      { icon: 'Gift', title: 'Free. Unlimited.', description: 'No signup, no watermarks. Compress as many images as you want.' },
      { icon: 'Eye', title: 'Looks the same', description: 'Smart compression keeps visuals sharp. Most people won\'t notice a difference.' },
      { icon: 'ShieldCheck', title: 'Private and temporary', description: 'Files are processed securely and deleted after one hour. Nothing sticks around.' },
    ],
    howItWorks: [
      { step: 1, title: 'Upload your images', text: 'Drag and drop JPG, PNG, or WebP files. Multiple images at once – we\'ll compress and zip them.' },
      { step: 2, title: 'Compress without losing quality', text: 'Smart compression reduces file size while keeping visuals sharp. Processing runs 100% in your browser.' },
      { step: 3, title: 'Download or share', text: 'Download your compressed images or share them beautifully with Ruom.' },
    ],
    whyItMatters: 'Large image files slow down websites, make emails bounce, and turn client deliveries into a chore. Compressed images load faster, share easier, and look just as good. For designers, freelancers, and creatives – smaller files mean happier clients and smoother workflows.',
    faqs: [
      { q: 'How to compress images without losing quality?', a: 'Use our tool – we apply smart compression that keeps visuals sharp while cutting file size. Most people can\'t tell the difference. For web and email, aim for under 1 MB per image.' },
      { q: 'Is this really free?', a: 'Yes. No signup. No limits. Compress as many images as you need.' },
      { q: 'Which formats are supported?', a: 'PNG, JPG and WebP. We handle the most common formats so you don\'t have to convert first.' },
      { q: 'How big should images be for email?', a: 'Under 1 MB per image is ideal. Most email servers limit attachments to 25 MB total. Our tool helps you stay within limits.' },
      { q: 'Can I compress multiple images at once?', a: 'Yes. Drop multiple files – we compress each and bundle them in a ZIP for download.' },
      { q: 'Are my images stored after processing?', a: 'No. Everything runs in your browser. Files are automatically deleted after 1 hour. We never keep copies.' },
      { q: 'What is Ruom?', a: 'Ruom lets you share your work in one beautiful link. No attachments, no accounts for the viewer. Just one link and everything is inside.', isRuom: true },
    ],
  },
}

export { SITE_URL }

export const TOOL_FAQ_IMAGE = '/Gemini_Generated_Image_n4m4aqn4m4aqn4m4.png'

export const TOOL_SLUGS = Object.keys(TOOL_PAGES)

export function getToolPage(slug) {
  return TOOL_PAGES[slug] || null
}
