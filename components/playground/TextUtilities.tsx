import { useState } from 'react';
import { download, useToolTask } from './tool-helpers';

export function TextOutput({ value, filename, onChange }: { value: string; filename: string; onChange?: (value: string) => void }) {
  const { message, busy, run, setMessage } = useToolTask();

  return (
    <>
      <label>Output<textarea value={value} readOnly={!onChange} onChange={onChange && ((event) => {
        onChange(event.target.value);
        setMessage('');
      })} rows={5} /></label>
      <div className="playground-demo-actions">
        <button className="playground-btn-sm" disabled={!value || busy} onClick={() => void run(async () => {
          try {
            await navigator.clipboard.writeText(value);
            setMessage('Copied.');
          } catch {
            setMessage('Select the output to copy it manually.');
          }
        })}>Copy output</button>
        <button className="playground-btn-sm" disabled={!value} onClick={() => download(new Blob([value], {
          type: filename.endsWith('.html') ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8',
        }), filename)}>Download</button>
      </div>
      {message && <p className="tool-feedback mono" role="status">{message}</p>}
    </>
  );
}

export function FileConverter() {
  const [mode, setMode] = useState('csv');
  const [input, setInput] = useState('');
  const [result, setResult] = useState('');
  const { busy, message, run } = useToolTask();
  const filename = mode === 'csv' ? 'converted.json' : mode === 'json' ? 'converted.csv' : 'converted.html';

  function convert() {
    setResult('');
    void run(async () => {
      if (mode === 'markdown') {
        const [{ marked }, { default: DOMPurify }] = await Promise.all([import('marked'), import('dompurify')]);
        const body = DOMPurify.sanitize(await marked.parse(input), { USE_PROFILES: { html: true } });
        setResult('<!doctype html>\n<meta charset="utf-8">\n<title>Converted Markdown</title>\n' + body);
        return;
      }

      const { default: Papa } = await import('papaparse');
      if (mode === 'csv') {
        const parsed = Papa.parse<Record<string, string>>(input, { header: true, skipEmptyLines: 'greedy' });
        if (parsed.errors.length) throw new Error(parsed.errors[0].message);
        if (Object.keys(parsed.meta.renamedHeaders ?? {}).length) throw new Error('CSV headers must be unique.');
        setResult(JSON.stringify(parsed.data, null, 2));
        return;
      }

      const records: unknown = JSON.parse(input);
      if (!Array.isArray(records) || !records.length || records.some((record) => !record || typeof record !== 'object' || Array.isArray(record))) {
        throw new Error('Enter a JSON array of objects.');
      }
      const fields = Array.from(new Set(records.flatMap((record) => Object.keys(record))));
      if (!fields.length) throw new Error('The JSON objects need at least one field.');
      setResult(Papa.unparse({
        fields,
        data: records.map((record) => fields.map((field) => {
          if (!Object.hasOwn(record, field)) return '';
          const value: unknown = record[field];
          return value !== null && typeof value === 'object' ? JSON.stringify(value) : value ?? '';
        })),
      }, { escapeFormulae: true }));
    });
  }

  return (
    <fieldset className="utility-fields" disabled={busy} aria-label="File conversion">
      <label>Conversion<select value={mode} onChange={(e) => { setMode(e.target.value); setResult(''); }}>
        <option value="csv">CSV → JSON</option><option value="json">JSON → CSV</option><option value="markdown">Markdown → HTML</option>
      </select></label>
      <label>Open a file<input type="file" accept=".csv,.json,.md,.markdown,.txt" onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) void run(async () => { setInput(await file.text()); setResult(''); });
      }} /></label>
      <label>Input<textarea rows={5} placeholder={mode === 'csv' ? 'name,score\nAda,7' : mode === 'json' ? '[{"name":"Ada","score":7}]' : '# Project notes\n\nA short summary.'} value={input} onChange={(e) => { setInput(e.target.value); setResult(''); }} /></label>
      <div className="playground-demo-actions"><button className="playground-btn" disabled={!input.trim()} onClick={convert}>Convert file</button></div>
      {message && <p className="tool-feedback mono" role="status">{message}</p>}
      {result && <TextOutput key={result} value={result} filename={filename} />}
    </fieldset>
  );
}

export function TextCleaner() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('clean');
  let result: string;
  if (mode === 'slug') {
    result = input.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  } else {
    const lines = input.split(/\r\n?|\n/).map((line) => line.trim().replace(/[\t ]+/g, ' ')).filter(Boolean);
    result = (mode === 'unique' ? Array.from(new Set(lines)) : lines).join('\n');
  }

  return (
    <div className="utility-fields">
      <label>Action<select value={mode} onChange={(e) => setMode(e.target.value)}>
        <option value="clean">Clean spacing and empty lines</option><option value="unique">Clean and remove duplicate lines</option><option value="slug">Create a URL slug</option>
      </select></label>
      <label>Text<textarea rows={5} placeholder={mode === 'slug' ? 'e.g. My New Portfolio Project' : 'Paste a list or a few lines of text…'} value={input} onChange={(e) => setInput(e.target.value)} /></label>
      <TextOutput key={result} value={result} filename="cleaned-text.txt" />
    </div>
  );
}

function colorFormats(hex: string) {
  const [r, g, b] = [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
  const [red, green, blue] = [r, g, b].map((channel) => channel / 255);
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const range = max - min;
  const light = (max + min) / 2;
  const saturation = range ? range / (1 - Math.abs(2 * light - 1)) : 0;
  let hue = 0;
  if (range) {
    if (max === red) hue = (green - blue) / range;
    else if (max === green) hue = (blue - red) / range + 2;
    else hue = (red - green) / range + 4;
  }
  return `HEX: ${hex}\nRGB: rgb(${r}, ${g}, ${b})\nHSL: hsl(${Math.round((hue * 60 + 360) % 360) % 360}, ${Math.round(saturation * 100)}%, ${Math.round(light * 100)}%)`;
}

export function PaletteConverter() {
  const [color, setColor] = useState('#3355ff');
  const [input, setInput] = useState('');
  const [palette, setPalette] = useState<string[]>([]);
  const [message, setMessage] = useState('');

  function convert() {
    const text = input.trim();
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx || !/^(?:#[\da-f]{3}|#[\da-f]{6}|(?:rgb|hsl)\([^()]+\))$/i.test(text) || !CSS.supports('color', text)) {
      setMessage('Enter a HEX, RGB, or HSL color.');
      return;
    }
    ctx.fillStyle = text;
    if (!/^#[\da-f]{6}$/i.test(ctx.fillStyle)) {
      setMessage('Use an opaque color without transparency.');
      return;
    }
    setColor(ctx.fillStyle);
    setMessage('');
  }

  const css = palette.length ? ':root {\n' + palette.map((hex, i) => `  --color-${i + 1}: ${hex};`).join('\n') + '\n}' : '';

  return (
    <div className="utility-fields">
      <div className="utility-columns">
        <label>Pick a color<input type="color" value={color} onChange={(e) => { setColor(e.target.value); setInput(e.target.value); setMessage(''); }} /></label>
        <label>HEX, RGB, or HSL<input placeholder="e.g. #3355FF or rgb(51, 85, 255)" value={input} onChange={(e) => setInput(e.target.value)} /></label>
      </div>
      <div className="playground-demo-actions">
        <button className="playground-btn-sm" onClick={convert}>Convert color</button>
        <button className="playground-btn-sm" disabled={palette.includes(color)} onClick={() => setPalette([...palette, color])}>Add to palette</button>
      </div>
      {message && <p className="tool-feedback mono" role="status">{message}</p>}
      <pre className="utility-output">{colorFormats(color)}</pre>
      {palette.length > 0 && <>
        <ul className="palette-swatches">{palette.map((hex) => <li key={hex}><button className="playground-btn-sm" onClick={() => setPalette(palette.filter((item) => item !== hex))} aria-label={`Remove ${hex}`}><span style={{ backgroundColor: hex }} />{hex} ×</button></li>)}</ul>
        <TextOutput key={css} value={css} filename="palette.css" />
      </>}
    </div>
  );
}
