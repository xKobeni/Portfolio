'use client';

import React, { useState, useRef, useEffect } from 'react';

const WORD_POOLS = {
  short: [
    'code runs on dreams',
    'pixel perfect design',
    'ship it fast',
    'git commit push',
    'flex box center',
    'async await resolve',
    'zero bugs shipped',
    'clean code wins',
    'deploy on friday',
    'close enough works',
    'the compiler knows',
    'trust the process',
    'edit undo repeat',
    'stack overflow saves',
    'console log everything',
    'it works on mine',
    'npm install fix',
    'type safety matters',
    'read the docs first',
    'prettier saves friendships',
    'docker container ready',
    'the edge case broke',
    'merge conflict resolved',
    'refactor later maybe',
    'code review monday',
  ],
  medium: [
    'the quick brown fox jumps over the lazy dog near the river bank at dawn',
    'pack my box with five dozen liquor jugs and ship them across the ocean',
    'a wizard job is to vex chumps quickly in fog while brewing potions',
    'two driven jocks help fax my big quiz over the phone line at noon',
    'sphinx of black quartz judge my vow before the sun sets on the hill',
    'how vexingly quick daft zebras jump over the sleeping lion at night',
    'the five boxing wizards jump quickly across the mat in the gymnasium',
    'jeopardy alex trebek fun tv quiz game show brings joy to many viewers',
    'sympathizing would fix quaker objectives and bring peace to the world',
    'the jay pig fox zebra and my wolves quack loudly in the morning rain',
    'programming is the art of telling another human what one wants the computer to do',
    'every great developer you know got there by solving problems they were unqualified to solve',
    'the best code is no code at all every line of code you write is a line of code you have to maintain',
  ],
  long: [
    'the best interface is no interface is the golden rule of design if you can find a way to remove the interface do it the user will thank you',
    'first solve the problem then write the code the difference between a programmer and a developer is that a developer knows how to decompose a problem',
    'any fool can write code that a computer can understand good programmers write code that humans can understand',
    'programming is not about typing it is about thinking you have to think before you type and you have to think about what the computer needs to do',
    'the most dangerous phrase in our language is we have always done it this way that is how bugs are born and how innovation dies slowly',
    'premature optimization is the root of all evil but that does not mean we should ignore performance entirely finding the right balance is the key to great software',
    'code is like humor when you have to explain it it is bad that means the naming is wrong the logic is unclear or the architecture has fundamental problems',
    'fix the cause not the symptom the symptoms are just the tip of the iceberg underneath lies a mountain of technical debt and architectural decay',
    'the only way to go fast is to go well that means writing clean code reading the code before you change it and always leaving the code better than you found it',
    'first make it work then make it right then make it fast in that order do not try to optimize code that does not work because you will waste your time',
  ],
};

const PASSAGE_LENGTHS = ['short', 'medium', 'long'] as const;
type Difficulty = (typeof PASSAGE_LENGTHS)[number];

export const TypingTest: React.FC = () => {
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [target, setTarget] = useState(WORD_POOLS.medium[0]);
  const [input, setInput] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const complete = input.length === target.length;

  useEffect(() => {
    if (startedAt === null || complete) return;
    const timer = window.setInterval(() => setElapsed(performance.now() - startedAt), 100);
    return () => window.clearInterval(timer);
  }, [startedAt, complete]);

  const reset = (passage: string) => {
    setTarget(passage);
    setInput('');
    setStartedAt(null);
    setElapsed(0);
    inputRef.current?.focus();
  };

  const choosePassage = (length: Difficulty) => {
    setDifficulty(length);
    const passages = WORD_POOLS[length];
    reset(passages[(passages.indexOf(target) + 1) % passages.length]);
  };

  const handleInput = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.target.value.slice(0, target.length);
    const now = performance.now();
    const start = startedAt ?? now;
    if (startedAt === null && next) setStartedAt(start);
    setInput(next);
    if (next.length === target.length) setElapsed(now - start);
  };

  const correct = input.split('').filter((character, index) => character === target[index]).length;
  const accuracy = input.length ? Math.round(100 * correct / input.length) : null;
  const wpm = elapsed >= 1000 ? Math.round((correct / 5) / (elapsed / 60000)) : null;
  const seconds = (elapsed / 1000).toFixed(1);

  return (
    <div className="playground-demo">
      <div className="typing-difficulty" role="group" aria-label="Passage length">
        {PASSAGE_LENGTHS.map((length) => (
          <button
            key={length}
            type="button"
            className={`playground-btn-sm ${difficulty === length ? 'active' : ''}`}
            aria-pressed={difficulty === length}
            onClick={() => choosePassage(length)}
            data-cursor
          >
            {length}
          </button>
        ))}
      </div>

      <div
        className="typing-progress-bar"
        role="progressbar"
        aria-label="Passage progress"
        aria-valuenow={Math.round((input.length / target.length) * 100)}
      >
        <div className="typing-progress-fill" style={{ width: `${(input.length / target.length) * 100}%` }} />
      </div>

      <span id="typing-passage" hidden>{target}</span>
      <p className="typing-target" aria-hidden="true">
        {Array.from(target, (character, index) => (
          <span
            key={index}
            className={`typing-char ${index < input.length
              ? input[index] === character ? 'correct' : 'incorrect'
              : index === input.length ? 'cursor' : ''}`}
          >
            {character}
          </span>
        ))}
      </p>

      <textarea
        ref={inputRef}
        className="typing-input"
        aria-label="Type the passage"
        aria-describedby="typing-passage"
        value={input}
        onChange={handleInput}
        onPaste={(event) => event.preventDefault()}
        onDrop={(event) => event.preventDefault()}
        onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }}
        readOnly={complete}
        maxLength={target.length}
        placeholder="Start typing to begin"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
      />

      <div className="typing-results" aria-label="Typing metrics">
        <div className="typing-result">
          <span className="typing-result-value">{wpm ?? '–'}</span>
          <span className="typing-result-label">WPM</span>
        </div>
        <div className="typing-result">
          <span className="typing-result-value">{accuracy === null ? '–' : `${accuracy}%`}</span>
          <span className="typing-result-label">Accuracy</span>
        </div>
        <div className="typing-result">
          <span className="typing-result-value">{seconds}s</span>
          <span className="typing-result-label">Time</span>
        </div>
        <div className="typing-result">
          <span className="typing-result-value">{correct}/{target.length}</span>
          <span className="typing-result-label">Correct</span>
        </div>
      </div>

      <p className="tool-feedback mono" role="status">
        {complete ? 'Passage complete' : 'The timer starts on your first keystroke.'}
      </p>

      <div className="playground-demo-actions">
        <button type="button" className="playground-btn" onClick={() => choosePassage(difficulty)} data-cursor>
          New passage
        </button>
        <button type="button" className="playground-btn-sm" onClick={() => reset(target)} data-cursor>
          Retry passage
        </button>
      </div>
    </div>
  );
};
