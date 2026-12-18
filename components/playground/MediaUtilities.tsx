import { useState } from 'react';
import { download, useToolTask } from './tool-helpers';

export function ImageConverter() {
  const [file, setFile] = useState<File>();
  const [format, setFormat] = useState('image/webp');
  const [edge, setEdge] = useState('');
  const [result, setResult] = useState<{ blob: Blob; name: string; width: number; height: number }>();
  const { busy, message, run } = useToolTask();

  function convert() {
    if (!file) return;
    setResult(undefined);
    void run(async () => {
      const image = await createImageBitmap(file);
      try {
        const maxEdge = edge ? Number(edge) : Math.max(image.width, image.height);
        if (!Number.isInteger(maxEdge) || maxEdge < 1) throw new Error('Enter a positive whole number for the maximum side.');
        const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Image conversion is unavailable in this browser.');
        if (format === 'image/jpeg') {
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format, 0.9));
        if (!blob || blob.type !== format) throw new Error('Could not export the selected image format.');
        const extension = format === 'image/jpeg' ? 'jpg' : format.split('/')[1];
        setResult({ blob, name: file.name.replace(/\.[^.]+$/, '') + '.' + extension, width: canvas.width, height: canvas.height });
      } finally {
        image.close();
      }
    });
  }

  return (
    <fieldset className="utility-fields" disabled={busy} aria-label="Image conversion">
      <label>Image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { setFile(e.target.files?.[0]); setResult(undefined); }} /></label>
      <label>Output format<select value={format} onChange={(e) => { setFormat(e.target.value); setResult(undefined); }}>
        <option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option>
      </select></label>
      <label>Maximum side in pixels<input type="number" min="1" step="1" placeholder="Keep original size" value={edge} onChange={(e) => { setEdge(e.target.value); setResult(undefined); }} /></label>
      <div className="playground-demo-actions">
        <button className="playground-btn" disabled={!file} onClick={convert}>Convert image</button>
        {result && <button className="playground-btn-sm" onClick={() => download(result.blob, result.name)}>Download image</button>}
      </div>
      <p className="tool-feedback mono" role="status">{message || (result ? `${result.width} × ${result.height} px · ${file?.size.toLocaleString()} → ${result.blob.size.toLocaleString()} bytes` : 'Resizing preserves the full image and its proportions.')}</p>
    </fieldset>
  );
}

export function BatchRenamer() {
  const [files, setFiles] = useState<File[]>([]);
  const [prefix, setPrefix] = useState('');
  const [search, setSearch] = useState('');
  const [replacement, setReplacement] = useState('');
  const [number, setNumber] = useState(false);
  const { busy, message, run } = useToolTask();
  const names = files.map((file, i) => {
    const original = search ? file.name.replaceAll(search, replacement) : file.name;
    const sequence = number ? String(i + 1).padStart(2, '0') + '-' : '';
    return Array.from(prefix + sequence + original, (character) =>
      character.charCodeAt(0) < 32 || '<>:"/\\|?*'.includes(character) ? '-' : character,
    ).join('').replace(/[. ]+$/, '');
  });
  const invalid = names.some((name) => !name || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name));
  const duplicate = new Set(names.map((name) => name.toLowerCase())).size !== names.length;

  function exportZip() {
    void run(async () => {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      files.forEach((file, index) => zip.file(names[index], file));
      download(await zip.generateAsync({ type: 'blob' }), 'renamed-files.zip');
    });
  }

  return (
    <fieldset className="utility-fields" aria-label="Batch rename" disabled={busy}>
      <label>Files<input type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []))} /></label>
      <label>Prefix<input placeholder="e.g. portfolio-" value={prefix} onChange={(e) => setPrefix(e.target.value)} /></label>
      <div className="utility-columns">
        <label>Find in filename<input placeholder="e.g. Screenshot" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <label>Replace with<input placeholder="e.g. cover (blank to remove)" value={replacement} onChange={(e) => setReplacement(e.target.value)} /></label>
      </div>
      <label className="pw-checkbox"><input type="checkbox" checked={number} onChange={(e) => setNumber(e.target.checked)} /> Add sequence numbers</label>
      {files.length > 0 && <ul className="utility-list">{files.map((file, i) => <li key={i}>{file.name} → <strong>{names[i]}</strong></li>)}</ul>}
      <div className="playground-demo-actions"><button className="playground-btn" onClick={exportZip} disabled={!files.length || duplicate || invalid}>Download ZIP</button></div>
      <p className="tool-feedback mono" role="status">{message || (invalid ? 'Choose valid output file names.' : duplicate ? 'Resolve duplicate names before exporting.' : '')}</p>
    </fieldset>
  );
}

type PdfPage = { id: number; source: import('pdf-lib').PDFDocument; file: string; index: number };

export function PdfOrganizer() {
  const [pages, setPages] = useState<PdfPage[]>([]);
  const { busy, message, run } = useToolTask();

  function addFiles(files: File[]) {
    if (!files.length) return;
    void run(async () => {
      const { PDFDocument } = await import('pdf-lib');
      const added: Omit<PdfPage, 'id'>[] = [];
      for (const file of files) {
        const source = await PDFDocument.load(await file.arrayBuffer());
        added.push(...source.getPageIndices().map((index) => ({ source, file: file.name, index })));
      }
      setPages((existing) => {
        const maxId = existing.reduce((max, page) => Math.max(max, page.id), 0);
        return [...existing, ...added.map((page, i) => ({ ...page, id: maxId + i + 1 }))];
      });
    });
  }

  function move(index: number, amount: number) {
    setPages((current) => {
      const next = [...current];
      [next[index], next[index + amount]] = [next[index + amount], next[index]];
      return next;
    });
  }

  function exportPdf() {
    void run(async () => {
      const { PDFDocument } = await import('pdf-lib');
      const output = await PDFDocument.create();
      let pending: PdfPage[] = [];
      for (const page of pages) {
        if (pending.length && pending[0].source !== page.source) {
          const copies = await output.copyPages(pending[0].source, pending.map((item) => item.index));
          copies.forEach((copy) => output.addPage(copy));
          pending = [];
        }
        pending.push(page);
      }
      if (pending.length) {
        const copies = await output.copyPages(pending[0].source, pending.map((item) => item.index));
        copies.forEach((copy) => output.addPage(copy));
      }
      download(new Blob([new Uint8Array(await output.save())], { type: 'application/pdf' }), 'organized.pdf');
    });
  }

  return (
    <fieldset className="utility-fields" disabled={busy} aria-label="PDF organization">
      <label>Add PDF files<input type="file" accept="application/pdf,.pdf" multiple onChange={(e) => {
        addFiles(Array.from(e.target.files ?? []));
        e.target.value = '';
      }} /></label>
      <p className="tool-feedback mono" role="status">{message || (busy ? 'Processing PDFs…' : `${pages.length} pages in export order`)}</p>
      {pages.length > 0 && <ol className="utility-list">{pages.map((page, i) => (
        <li key={page.id}><span>{page.file} · Page {page.index + 1}</span><div className="playground-demo-actions">
          <button className="playground-btn-sm" aria-label={`Move page ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
          <button className="playground-btn-sm" aria-label={`Move page ${i + 1} down`} disabled={i === pages.length - 1} onClick={() => move(i, 1)}>↓</button>
          <button className="playground-btn-sm" aria-label={`Remove page ${i + 1}`} onClick={() => setPages((current) => current.filter((item) => item.id !== page.id))}>Remove</button>
        </div></li>
      ))}</ol>}
      <div className="playground-demo-actions"><button className="playground-btn" disabled={!pages.length} onClick={exportPdf}>Download PDF</button></div>
    </fieldset>
  );
}
