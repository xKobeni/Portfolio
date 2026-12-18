import { useState } from 'react';
import { download, useToolTask } from './tool-helpers';

const themes = {
  Minimal: { dark: '#12141a', light: '#ffffff' },
  Cobalt: { dark: '#183489', light: '#f0f4ff' },
  Midnight: { dark: '#182038', light: '#dce6ff' },
  Forest: { dark: '#143c2e', light: '#eef8ed' },
};
type Theme = keyof typeof themes;

export function QrGenerator() {
  const [content, setContent] = useState('');
  const [theme, setTheme] = useState<Theme>('Minimal');
  const [result, setResult] = useState<{ svg: string; png: Blob }>();
  const { busy, message, run } = useToolTask();

  function generate() {
    setResult(undefined);
    void run(async () => {
      const { default: QRCode } = await import('qrcode');
      const options = { color: themes[theme], margin: 4, width: 512, errorCorrectionLevel: 'M' as const };
      const canvas = document.createElement('canvas');
      const [svg] = await Promise.all([
        QRCode.toString(content, { ...options, type: 'svg' }),
        QRCode.toCanvas(canvas, content, options),
      ]);
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!png) throw new Error('Could not create the PNG.');
      setResult({ svg, png });
    });
  }

  return (
    <fieldset className="utility-fields" disabled={busy} aria-label="QR code generation">
      <label>Link or text<textarea rows={3} placeholder="e.g. https://example.com" value={content} onChange={(e) => { setContent(e.target.value); setResult(undefined); }} /></label>
      <label>Theme<select value={theme} onChange={(e) => { setTheme(e.target.value as Theme); setResult(undefined); }}>
        {Object.keys(themes).map((option) => <option key={option}>{option}</option>)}
      </select></label>
      <div className="playground-demo-actions"><button className="playground-btn" disabled={!content.trim()} onClick={generate}>Generate QR code</button></div>
      {message && <p className="tool-feedback mono" role="status">{message}</p>}
      {result && <>
        <div className="qr-preview" role="img" aria-label={`${theme} QR code preview`} style={{ backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(result.svg)}")` }} />
        <div className="playground-demo-actions">
          <button className="playground-btn-sm" onClick={() => download(result.png, 'qr-code.png')}>Download PNG</button>
          <button className="playground-btn-sm" onClick={() => download(new Blob([result.svg], { type: 'image/svg+xml' }), 'qr-code.svg')}>Download SVG</button>
        </div>
      </>}
    </fieldset>
  );
}
