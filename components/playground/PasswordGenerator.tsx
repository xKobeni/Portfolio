'use client';

import React, { useState } from 'react';

const CHARACTER_SETS = {
  Uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  Lowercase: 'abcdefghijklmnopqrstuvwxyz',
  Numbers: '0123456789',
  Symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?',
};

type CharacterSet = keyof typeof CHARACTER_SETS;
const options = Object.keys(CHARACTER_SETS) as CharacterSet[];

function createPassword(length: number, pools: string[]) {
  const alphabet = pools.join('');
  const range = 2 ** 32;
  const limit = range - (range % alphabet.length);
  const random = new Uint32Array(64);
  let offset = random.length;
  let password: string;

  // Reject out-of-range draws and candidates missing a selected character type.
  do {
    password = '';
    while (password.length < length) {
      if (offset === random.length) {
        crypto.getRandomValues(random);
        offset = 0;
      }
      const value = random[offset++];
      if (value < limit) password += alphabet[value % alphabet.length];
    }
  } while (!pools.every((pool) => Array.from(password).some((character) => pool.includes(character))));

  return password;
}

export const PasswordGenerator: React.FC = () => {
  const [length, setLength] = useState(20);
  const [selected, setSelected] = useState(options);
  const [excludeSimilar, setExcludeSimilar] = useState(false);
  const [password, setPassword] = useState('');
  const [copyFeedback, setCopyFeedback] = useState<{ password: string; message: string } | null>(null);

  const clearOutput = () => {
    setPassword('');
    setCopyFeedback(null);
  };

  const generate = () => {
    if (!selected.length) return;
    const pools = selected.map((option) => {
      const characters = CHARACTER_SETS[option];
      return excludeSimilar ? characters.replace(/[Il1O0o]/g, '') : characters;
    });
    setPassword(createPassword(length, pools));
    setCopyFeedback(null);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopyFeedback({ password, message: 'Copied to clipboard.' });
    } catch {
      setCopyFeedback({ password, message: 'Clipboard unavailable. Select the password to copy it manually.' });
    }
  };

  return (
    <div className="playground-demo">
      <div className="pw-option">
        <label htmlFor="password-length" className="mono">
          Length <output htmlFor="password-length">{length}</output>
        </label>
        <input
          id="password-length"
          type="range"
          min={8}
          max={64}
          value={length}
          onChange={(event) => { setLength(Number(event.target.value)); clearOutput(); }}
        />
      </div>

      <fieldset className="pw-options">
        <legend className="mono">Character types</legend>
        <div className="pw-checkboxes">
          {options.map((option) => (
            <label className="pw-checkbox" key={option}>
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={(event) => {
                  setSelected(event.target.checked ? [...selected, option] : selected.filter((value) => value !== option));
                  clearOutput();
                }}
              />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="pw-checkbox">
        <input
          type="checkbox"
          checked={excludeSimilar}
          onChange={(event) => { setExcludeSimilar(event.target.checked); clearOutput(); }}
        />
        <span>Exclude lookalikes (I, l, 1, O, 0, o)</span>
      </label>

      <div className="pw-output">
        <input className="pw-text mono" aria-label="Generated password" value={password} placeholder="Generate a password" readOnly />
      </div>

      <p className="tool-feedback mono" role="status">
        {!selected.length
          ? 'Select at least one character type.'
          : copyFeedback && copyFeedback.password === password
            ? copyFeedback.message
            : password ? 'Password generated.' : 'Generated locally in your browser.'}
      </p>

      <div className="playground-demo-actions">
        <button type="button" className="playground-btn" onClick={generate} disabled={!selected.length} data-cursor>
          Generate
        </button>
        <button type="button" className="playground-btn-sm" onClick={copy} disabled={!password} data-cursor>
          Copy
        </button>
      </div>
    </div>
  );
};
