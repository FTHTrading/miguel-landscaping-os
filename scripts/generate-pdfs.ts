import fs from 'node:fs';
import path from 'node:path';
import { PDF_CATALOG, generateFillablePdf } from '../src/lib/pdf-generator';

async function main() {
  const outDir = path.join(process.cwd(), 'public', 'downloads');
  fs.mkdirSync(outDir, { recursive: true });

  for (const meta of PDF_CATALOG) {
    const bytes = await generateFillablePdf(meta.docType, {
      companyName: "Miguel's Landscaping",
      heritageBadge: 'Central Florida Craft Since 2006',
      phoneDisplay: '(407) 555-0194',
      siteUrl: 'https://miguelslandscaping.com',
    });
    const outPath = path.join(outDir, meta.filename);
    fs.writeFileSync(outPath, bytes);
    console.log(`Generated ${meta.filename} (${bytes.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
