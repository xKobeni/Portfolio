import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { download, useToolTask } from './tool-helpers';

type Point = { x: number; y: number };
type BlockStyle = { color: string; opacity: number };
type Area = Point & BlockStyle & { width: number; height: number };
type Source = { bitmap: ImageBitmap; filename: string };
type Drag = { id: number; start: Point; style: BlockStyle };

function makeArea(start: Point, end: Point, style: BlockStyle): Area {
  const x = Math.floor(Math.min(start.x, end.x));
  const y = Math.floor(Math.min(start.y, end.y));
  return {
    ...style,
    x,
    y,
    width: Math.ceil(Math.max(start.x, end.x)) - x,
    height: Math.ceil(Math.max(start.y, end.y)) - y,
  };
}

function imagePoint(event: PointerEvent<HTMLDivElement>, bitmap: ImageBitmap): Point {
  const bounds = event.currentTarget.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(bitmap.width, (event.clientX - bounds.left) * bitmap.width / bounds.width)),
    y: Math.max(0, Math.min(bitmap.height, (event.clientY - bounds.top) * bitmap.height / bounds.height)),
  };
}

export function ScreenshotRedactor() {
  const [source, setSource] = useState<Source>();
  const [areas, setAreas] = useState<Area[]>([]);
  const [draft, setDraft] = useState<Area>();
  const [brush, setBrush] = useState<BlockStyle>({ color: '#000000', opacity: 100 });
  const [selected, setSelected] = useState<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<Drag | null>(null);
  const loadVersion = useRef(0);
  const { busy, message, setMessage, run } = useToolTask();
  const style = selected === null ? brush : areas[selected] ?? brush;
  const hasTranslucentBlocks = areas.some((area) => area.opacity < 100);

  function updateStyle(patch: Partial<BlockStyle>) {
    if (selected === null) {
      setBrush((current) => ({ ...current, ...patch }));
    } else {
      setAreas((current) => current.map((area, index) => index === selected ? { ...area, ...patch } : area));
    }
  }

  function saveArea(area: Area) {
    setAreas((current) => [...current, area]);
    setBrush({ color: area.color, opacity: area.opacity });
    setSelected(null);
  }

  useEffect(() => () => { loadVersion.current += 1; }, []);

  useEffect(() => {
    if (!source) return;
    canvas.current?.getContext('2d')?.drawImage(source.bitmap, 0, 0);
    return () => source.bitmap.close();
  }, [source]);

  function load(file: File) {
    const version = ++loadVersion.current;
    pointer.current = null;
    setDraft(undefined);
    setAreas([]);
    setSelected(null);
    setSource(undefined);
    void run(async () => {
      const bitmap = await createImageBitmap(file);
      if (version !== loadVersion.current) {
        bitmap.close();
        return;
      }
      setSource({ bitmap, filename: file.name.replace(/\.[^.]+$/, '') || 'screenshot' });
    });
  }

  function startArea(event: PointerEvent<HTMLDivElement>) {
    if (!source || busy || pointer.current || event.button !== 0) return;
    const start = imagePoint(event, source.bitmap);
    event.currentTarget.setPointerCapture(event.pointerId);
    const blockStyle = { color: style.color, opacity: style.opacity };
    pointer.current = { id: event.pointerId, start, style: blockStyle };
    setDraft(makeArea(start, start, blockStyle));
    setMessage('');
  }

  function moveArea(event: PointerEvent<HTMLDivElement>) {
    if (!source || pointer.current?.id !== event.pointerId) return;
    setDraft(makeArea(pointer.current.start, imagePoint(event, source.bitmap), pointer.current.style));
  }

  function cancelArea(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    setDraft(undefined);
  }

  function finishArea(event: PointerEvent<HTMLDivElement>) {
    if (!source || pointer.current?.id !== event.pointerId) return;
    const { start, style: blockStyle } = pointer.current;
    const end = imagePoint(event, source.bitmap);
    cancelArea(event);
    if (Math.abs(start.x - end.x) < 1 || Math.abs(start.y - end.y) < 1) return;
    saveArea(makeArea(start, end, blockStyle));
  }

  function addByCoordinates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!source) return;
    const form = new FormData(event.currentTarget);
    const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((name) => Number(form.get(name)));

    if (![x, y, width, height].every(Number.isInteger) || x < 0 || y < 0 || width < 1 || height < 1
      || x + width > source.bitmap.width || y + height > source.bitmap.height) {
      setMessage('Enter a rectangle that fits inside the image.');
      return;
    }

    saveArea({ x, y, width, height, color: style.color, opacity: style.opacity });
    setMessage('');
  }

  function exportImage() {
    if (!source || !areas.length || pointer.current) return;
    void run(async () => {
      const output = document.createElement('canvas');
      output.width = source.bitmap.width;
      output.height = source.bitmap.height;
      const context = output.getContext('2d');
      if (!context) throw new Error('Image export is unavailable in this browser.');
      context.drawImage(source.bitmap, 0, 0);
      for (const { x, y, width, height, color, opacity } of areas) {
        context.fillStyle = color;
        context.globalAlpha = opacity / 100;
        context.fillRect(x, y, width, height);
      }
      const png = await new Promise<Blob | null>((resolve) => output.toBlob(resolve, 'image/png'));
      if (!png) throw new Error('The PNG could not be created.');
      download(png, source.filename + '-redacted.png');
    });
  }

  return (
    <fieldset className="utility-fields" disabled={busy} aria-label="Screenshot redaction">
      <label>Screenshot<input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) load(file);
          event.target.value = '';
        }}
      /></label>
      {source && (
        <>
          {areas.length > 0 && (
            <label>Style target<select
              value={selected ?? ''}
              disabled={!!draft}
              onChange={(event) => setSelected(event.target.value === '' ? null : Number(event.target.value))}
            >
              <option value="">New blocks</option>
              {areas.map((_, index) => <option key={index} value={index}>Block {index + 1}</option>)}
            </select></label>
          )}
          <div className="utility-columns">
            <label>Block color<input type="color" value={style.color} disabled={!!draft} onChange={(event) => updateStyle({ color: event.target.value })} /></label>
            <label><span>Opacity <output>{style.opacity}%</output></span><input
              type="range"
              aria-label="Block opacity"
              aria-valuetext={`${style.opacity}%`}
              min="1"
              max="100"
              value={style.opacity}
              disabled={!!draft}
              onChange={(event) => updateStyle({ opacity: Number(event.target.value) })}
            /></label>
          </div>
          {(style.opacity < 100 || hasTranslucentBlocks) && (
            <p className="tool-feedback mono">Use 100% opacity for private details. Translucent blocks leave the screenshot visible underneath.</p>
          )}
          <div
            className="redactor-stage"
            style={{ width: `min(100%, ${52 * source.bitmap.width / source.bitmap.height}dvh)` }}
            onPointerDown={startArea}
            onPointerMove={moveArea}
            onPointerUp={finishArea}
            onPointerCancel={cancelArea}
            onLostPointerCapture={cancelArea}
          >
            <canvas ref={canvas} width={source.bitmap.width} height={source.bitmap.height} role="img" aria-label="Screenshot redaction preview" />
            {(draft ? [...areas, draft] : areas).map(({ x, y, width, height, color, opacity }, index) => (
              <span className={`redactor-block${selected === index ? ' redactor-block-selected' : ''}`} key={index} aria-hidden="true" style={{
                left: `${x / source.bitmap.width * 100}%`,
                top: `${y / source.bitmap.height * 100}%`,
                width: `${width / source.bitmap.width * 100}%`,
                height: `${height / source.bitmap.height * 100}%`,
                backgroundColor: `color-mix(in srgb, ${color} ${opacity}%, transparent)`,
              }} />
            ))}
          </div>
          <p className="tool-feedback mono">Drag over anything you want to cover. Review the image before exporting.</p>
          <details>
            <summary>Add a block by coordinates</summary>
            <form key={source.filename} className="redactor-coordinates" onSubmit={addByCoordinates}>
              <div className="utility-columns">
                <label>Left (px)<input name="x" type="number" min="0" placeholder="0" required /></label>
                <label>Top (px)<input name="y" type="number" min="0" placeholder="0" required /></label>
                <label>Width (px)<input name="width" type="number" min="1" placeholder="120" required /></label>
                <label>Height (px)<input name="height" type="number" min="1" placeholder="40" required /></label>
              </div>
              <button className="playground-btn-sm" type="submit">Add block</button>
            </form>
          </details>
          <div className="playground-demo-actions">
            <button className="playground-btn-sm" disabled={!areas.length || !!draft} onClick={() => {
              setAreas((current) => current.slice(0, -1));
              if (selected === areas.length - 1) setSelected(null);
              setMessage('');
            }}>Undo last</button>
            <button className="playground-btn-sm" disabled={!areas.length || !!draft} onClick={() => { setAreas([]); setSelected(null); setMessage(''); }}>Clear all</button>
            <button className="playground-btn" disabled={!areas.length || !!draft} onClick={exportImage}>Download PNG</button>
          </div>
        </>
      )}
      <p className="tool-feedback mono" role="status">{message || (busy ? 'Processing image…' : source
        ? `${source.bitmap.width} × ${source.bitmap.height} px · ${areas.length} ${areas.length === 1 ? 'block' : 'blocks'}`
        : 'Choose a PNG, JPEG, or WebP. Your screenshot stays in your browser.')}</p>
    </fieldset>
  );
}
