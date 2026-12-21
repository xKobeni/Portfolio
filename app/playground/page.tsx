'use client';

import { useEffect, useRef, useState, type ComponentType } from 'react';
import dynamic from 'next/dynamic';
import { PageBreadcrumb } from '@/components/PageBreadcrumb';
import { getAllPlaygroundItems, type PlaygroundItem } from '@/lib/playground';
import { TypingTest } from '@/components/playground/TypingTest';
import { PasswordGenerator } from '@/components/playground/PasswordGenerator';

const toolComponents: Record<string, ComponentType> = {
  'typing-test': TypingTest,
  'password-generator': PasswordGenerator,
  'image-converter': dynamic(() => import('@/components/playground/MediaUtilities').then((module) => module.ImageConverter)),
  'batch-renamer': dynamic(() => import('@/components/playground/MediaUtilities').then((module) => module.BatchRenamer)),
  'pdf-organizer': dynamic(() => import('@/components/playground/MediaUtilities').then((module) => module.PdfOrganizer)),
  'palette-converter': dynamic(() => import('@/components/playground/TextUtilities').then((module) => module.PaletteConverter)),
  'file-converter': dynamic(() => import('@/components/playground/TextUtilities').then((module) => module.FileConverter)),
  'text-cleaner': dynamic(() => import('@/components/playground/TextUtilities').then((module) => module.TextCleaner)),
  'qr-generator': dynamic(() => import('@/components/playground/QrGenerator').then((module) => module.QrGenerator)),
  'spelling-corrector': dynamic(() => import('@/components/playground/LanguageUtilities').then((module) => module.SpellingCorrector)),
  'image-to-text': dynamic(() => import('@/components/playground/LanguageUtilities').then((module) => module.ImageToText)),
  'screenshot-redactor': dynamic(() => import('@/components/playground/ScreenshotRedactor').then((module) => module.ScreenshotRedactor)),
};

export default function ToolsPage() {
  const [activeTool, setActiveTool] = useState<PlaygroundItem | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const Tool = activeTool ? toolComponents[activeTool.id] : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (activeTool && dialog && !dialog.open) dialog.showModal();
  }, [activeTool]);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('tool-card-enter');
        observer.unobserve(target);
      }
    }, { threshold: 0.15 });
    grid.querySelectorAll('.tool-card').forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="view active">
      <div className="container">
        <div className="page-heading tools-heading">
          <PageBreadcrumb current="Tools" />
          <h1 className="project-title">Browser <em>Tools</em></h1>
          <p>Convert files and images, build color palettes, or clean up text. Each tool runs in your browser.</p>
        </div>

        <div className="tools-grid" ref={gridRef}>
          {getAllPlaygroundItems().map((item) => (
            <article className="tool-card" key={item.id} data-tool={item.id}>
              <div className="tool-card-preview" aria-hidden="true">
                {item.id === 'typing-test' ? (
                  <span className="tool-card-sample tool-card-sample--typing">Aa</span>
                ) : item.id === 'password-generator' ? (
                  <span className="tool-card-sample tool-card-sample--password">•••• ••••</span>
                ) : (
                  <span className="tool-card-sample tool-card-sample--utility">{item.sample}</span>
                )}
              </div>
              <h2 className="experiment-title" id={item.id}>{item.title}</h2>
              <p className="experiment-desc">{item.desc}</p>
              <button
                className="project-link tool-card-open"
                type="button"
                aria-label={`Open ${item.title}`}
                aria-haspopup="dialog"
                aria-controls="tool-dialog"
                onClick={(event) => {
                  event.currentTarget.focus({ preventScroll: true });
                  setActiveTool(item);
                }}
                data-cursor
              >
                Open tool <span aria-hidden="true">↗</span>
              </button>
            </article>
          ))}
        </div>

        <footer>
          <span>© 2026 Adrian Perce</span>
        </footer>
      </div>

      <dialog
        id="tool-dialog"
        className="tool-dialog"
        ref={dialogRef}
        aria-labelledby="tool-dialog-title"
        aria-describedby="tool-dialog-desc"
        onClose={() => setActiveTool(null)}
        onPointerDown={(event) => { pressedBackdrop.current = event.target === event.currentTarget; }}
        onClick={(event) => {
          const pressedOutside = pressedBackdrop.current;
          pressedBackdrop.current = false;
          if (!pressedOutside || event.target !== event.currentTarget) return;

          const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
          if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
            event.currentTarget.close();
          }
        }}
      >
        <div className="tool-dialog-inner">
          <div className="tool-dialog-header">
            <div>
              <h2 className="experiment-title" id="tool-dialog-title">{activeTool?.title}</h2>
              <p className="experiment-desc" id="tool-dialog-desc">{activeTool?.desc}</p>
            </div>
            <button className="project-link tool-dialog-close" type="button" onClick={() => dialogRef.current?.close()}>
              Close <span aria-hidden="true">×</span>
            </button>
          </div>
          {Tool && <div className="tool-dialog-body"><Tool /></div>}
        </div>
      </dialog>
    </div>
  );
}
