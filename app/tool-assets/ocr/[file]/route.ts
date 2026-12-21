import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const assets = {
  'worker.min.js': ['tesseract.js/dist/worker.min.js', 'application/javascript'],
  'tesseract-core-lstm.wasm.js': ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'application/javascript'],
  'eng.traineddata.gz': ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'application/octet-stream'],
} as const;

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(assets).map((file) => ({ file }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!Object.hasOwn(assets, file)) return new Response(null, { status: 404 });
  const [path, type] = assets[file as keyof typeof assets];
  const data = await readFile(join(process.cwd(), 'node_modules', path));
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': type } });
}
