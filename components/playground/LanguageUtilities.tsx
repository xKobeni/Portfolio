import { useEffect, useRef, useState } from 'react';
import type NSpell from 'nspell';
import type { Worker } from 'tesseract.js';
import { TextOutput } from './TextUtilities';
import { useToolTask } from './tool-helpers';

const wordPattern = /https?:[^\s]+|www\.[^\s]+|[\w.+-]+@[\w.-]+\.[a-z]{2,}|[\p{L}]+(?:['’][\p{L}]+)*/giu;
const commonTypos = new Map([
  ['teh', 'the'],
  ['adn', 'and'],
  ['taht', 'that'],
  ['thier', 'their'],
  ['wiht', 'with'],
]);
type Suggestion = { word: string; options: string[]; selected: string };

function matchCase(word: string, suggestion: string) {
  if (word === word.toUpperCase()) return suggestion.toUpperCase();
  if (word[0] === word[0].toUpperCase()) return suggestion[0].toUpperCase() + suggestion.slice(1);
  return suggestion;
}

export function SpellingCorrector() {
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const speller = useRef<NSpell | null>(null);
  const { busy, message, setMessage, run } = useToolTask();
  const replacements = new Map(suggestions?.map(({ word, selected }) => [word, selected]));
  const output = suggestions && input.replace(wordPattern, (word) => replacements.get(word) ?? word);

  function checkSpelling() {
    setSuggestions(null);
    void run(async () => {
      if (!speller.current) {
        const [{ default: createSpeller }, response] = await Promise.all([import('nspell'), fetch('/tool-assets/english')]);
        if (!response.ok) throw new Error('The English dictionary could not be loaded.');
        speller.current = createSpeller(await response.json());
      }

      const words = Array.from(new Set(input.match(wordPattern) ?? []));
      const result = [];
      for (const [index, word] of words.entries()) {
        if (index % 12 === 0) await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
        if (!/^\p{L}/u.test(word) || /[:@.]/.test(word)) continue;
        const normalized = word.replaceAll('’', "'");
        if (speller.current.correct(normalized)) continue;
        const preferred = commonTypos.get(normalized.toLowerCase());
        const ranked = speller.current.suggest(normalized);
        if (preferred) ranked.unshift(preferred);
        const options = Array.from(new Set(ranked
          .map((suggestion) => matchCase(word, suggestion))
          .filter((suggestion) => suggestion !== word))).slice(0, 5);
        if (options.length) result.push({ word, options, selected: options[0] });
      }
      setSuggestions(result);
      setMessage(result.length
        ? `${result.length} words with suggestions. Review them before copying.`
        : 'No spelling suggestions found.');
    });
  }

  return (
    <fieldset className="utility-fields" disabled={busy} aria-label="English spelling correction">
      <label>English text<textarea rows={5} maxLength={8000} placeholder="e.g. I recieved teh package." value={input} onChange={(event) => {
        setInput(event.target.value);
        setSuggestions(null);
        setMessage('');
      }} /></label>
      <div className="playground-demo-actions"><button className="playground-btn" disabled={!input.trim()} onClick={checkSpelling}>{busy ? 'Checking…' : 'Check spelling'}</button></div>
      {message && <p className="tool-feedback mono" role="status">{message}</p>}
      {!!suggestions?.length && <ul className="utility-list">
        {suggestions.map(({ word, options, selected }) => <li key={word}>
          <label>{word}<select value={selected} onChange={(event) => {
            const next = event.target.value;
            setSuggestions((items) => items?.map((item) => item.word === word ? { ...item, selected: next } : item) ?? null);
          }}>
            <option value={word}>Keep “{word}”</option>
            {options.map((option) => <option key={option}>{option}</option>)}
          </select></label>
        </li>)}
      </ul>}
      {output !== null && <TextOutput key={output} value={output} filename="corrected-text.txt" />}
    </fieldset>
  );
}

export function ImageToText() {
  const [file, setFile] = useState<File>();
  const [output, setOutput] = useState<string | null>(null);
  const [progress, setProgress] = useState('');
  const worker = useRef<Worker | null>(null);
  const job = useRef(0);
  const { busy, message, setMessage, run } = useToolTask();

  useEffect(() => () => {
    job.current += 1;
    const instance = worker.current;
    worker.current = null;
    if (instance) void instance.terminate().catch(() => {});
  }, []);

  function extract() {
    if (!file) return;
    const current = ++job.current;
    setOutput(null);
    setProgress('Loading English OCR…');
    void run(async () => {
      const { createWorker } = await import('tesseract.js');
      if (current !== job.current) return;
      const instance = await createWorker('eng', 1, {
        workerPath: '/tool-assets/ocr/worker.min.js',
        corePath: '/tool-assets/ocr/tesseract-core-lstm.wasm.js',
        langPath: '/tool-assets/ocr',
        workerBlobURL: false,
        logger: ({ status, progress }) => {
          if (current === job.current && status === 'recognizing text') {
            setProgress(`Reading image… ${Math.round(progress * 100)}%`);
          }
        },
      });
      if (current !== job.current) {
        await instance.terminate();
        return;
      }
      worker.current = instance;

      try {
        const bitmap = await createImageBitmap(file);
        const canvas = document.createElement('canvas');
        try {
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const context = canvas.getContext('2d');
          if (!context) throw new Error('Image reading is unavailable in this browser.');
          context.fillStyle = '#fff';
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(bitmap, 0, 0);
        } finally {
          bitmap.close();
        }
        if (current !== job.current) return;
        const { data } = await instance.recognize(canvas);
        if (current !== job.current) return;
        const text = data.text.trim();
        setOutput(text || null);
        if (!text) setMessage('No text detected. Try a sharper image with clear printed text.');
      } finally {
        if (worker.current === instance) {
          worker.current = null;
          await instance.terminate();
        }
      }
    });
  }

  return (
    <fieldset className="utility-fields" disabled={busy} aria-label="Image to text conversion">
      <label>Image<input type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onChange={(event) => {
        setFile(event.target.files?.[0]);
        setOutput(null);
        setMessage('');
        setProgress('');
      }} /></label>
      <div className="playground-demo-actions"><button className="playground-btn" disabled={!file} onClick={extract}>Extract text</button></div>
      <p className="tool-feedback mono" role="status">{message || (busy ? progress : output ? 'Review the extracted text before using it.' : 'Best with clear printed English. Your image stays in your browser.')}</p>
      {output !== null && <TextOutput value={output} onChange={setOutput} filename="extracted-text.txt" />}
    </fieldset>
  );
}
