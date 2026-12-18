import { useState } from 'react';

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function useToolTask() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await task();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The operation could not be completed.');
    } finally {
      setBusy(false);
    }
  }

  return { busy, message, setMessage, run };
}
