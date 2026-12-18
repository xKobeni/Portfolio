'use client';

import React, { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { usePageTransition } from '@/components/PageTransitionContext';
import { PageBreadcrumb } from '@/components/PageBreadcrumb';
import { getAllExperiments, ExperimentItem } from '@/lib/experiments';

// Keep Ukay in the catalog without including it in the public grid or counts.
const experiments = getAllExperiments().filter((exp) => !exp.hidden);
const categories = ['All', ...Array.from(new Set(experiments.map((exp) => exp.category))).sort()];

type ImageViewerProps = { onViewImage?: (exp: ExperimentItem) => void };

const ExperimentCard: React.FC<{ exp: ExperimentItem } & ImageViewerProps> = ({ exp, onViewImage }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    let frame: number;
    let t = 0;

    const draw = () => {
      t += 0.015;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cols = 8;
      const rows = 6;
      const cellW = canvas.width / cols;
      const cellH = canvas.height / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cellW + cellW / 2;
          const y = r * cellH + cellH / 2;
          const dist = Math.sqrt((c - cols / 2) ** 2 + (r - rows / 2) ** 2);
          const size = 2 + Math.sin(t + dist * 0.5) * 2;
          const opacity = 0.15 + Math.sin(t * 0.7 + dist * 0.4) * 0.1;
          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(51,85,255,${opacity})`;
          ctx.fill();
        }
      }

      frame = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  const thumbnail = exp.image && (
    <Image src={exp.image} alt="" fill sizes="(max-width: 384px) calc(100vw - 44px), 340px" />
  );

  return (
    <article className="lab-card">
      <div className="experiment-canvas-wrap lab-card-media">
        {thumbnail && onViewImage ? (
          <button
            type="button"
            className="lab-card-preview"
            aria-label={`View image for ${exp.title}`}
            aria-haspopup="dialog"
            aria-controls="lab-image-dialog"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              onViewImage(exp);
            }}
          >
            {thumbnail}
            <span className="lab-image-cue mono" aria-hidden="true">View image ↗</span>
          </button>
        ) : thumbnail ? (
          <div className="lab-card-preview">{thumbnail}</div>
        ) : (
          <>
            <div className="experiment-gradient" style={{ background: exp.gradient }} />
            <canvas ref={canvasRef} className="experiment-canvas" aria-hidden="true" />
          </>
        )}
      </div>
      <div className="lab-card-body">
        <h2 className="experiment-title">{exp.title}</h2>
        <p className="experiment-desc">{exp.desc}</p>
        <div className="lab-card-footer">
          <div className="experiment-meta mono">
            <span>{exp.tag}</span>
            <span>{exp.year}</span>
          </div>
          {(exp.github || exp.live) && (
            <div className="lab-card-links">
              {exp.live && (
                <a
                  href={exp.live}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="project-link lab-card-link"
                  aria-label={`Live demo for ${exp.title}`}
                  data-cursor
                >
                  Live demo <span aria-hidden="true">↗</span>
                </a>
              )}
              {exp.github && (
                <a
                  href={exp.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="project-link lab-card-link"
                  aria-label={`Source for ${exp.title}`}
                  data-cursor
                >
                  Source <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default function LabPage() {
  const { navigate } = usePageTransition();
  const [category, setCategory] = useState('All');
  const [preview, setPreview] = useState<ExperimentItem | null>(null);
  const imageViewer: ImageViewerProps = {
    // onViewImage: setPreview,
  };
  const gridRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const visibleExperiments = category === 'All'
    ? experiments
    : experiments.filter((exp) => exp.category === category);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (preview && dialog && !dialog.open) dialog.showModal();
  }, [preview]);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('lab-card-enter');
        observer.unobserve(target);
      }
    }, { threshold: 0.15 });

    grid.querySelectorAll('.lab-card:not(.lab-card-enter)').forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [category]);

  return (
    <div className="view active" id="view-lab">
      <div className="container">
        <div className="page-heading">
          <PageBreadcrumb current="R&D" />
          <h1 className="project-title" style={{ marginTop: '0', fontSize: 'clamp(44px, 7vw, 90px)' }}>
            Research &<br />
            <em style={{ color: 'var(--accent)', fontStyle: 'italic' }}>Development</em>
          </h1>
          <p style={{ marginTop: '24px', maxWidth: '480px', color: 'var(--muted)', fontSize: '16px', lineHeight: '1.7' }}>
            Where ideas become prototypes. A collection of AI experiments, productivity tools, games, machine learning projects, and developer utilities built to explore new technologies and refine engineering skills.
          </p>
        </div>

        <div className="lab-filters">
          <div className="lab-filter-options" role="group" aria-label="Filter projects by category">
            {categories.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={category === option}
                aria-controls="lab-experiments"
                onClick={() => setCategory(option)}
                data-cursor
              >
                {option}
              </button>
            ))}
          </div>
          <span className="lab-filter-count mono" role="status">
            {visibleExperiments.length} {visibleExperiments.length === 1 ? 'project' : 'projects'}
          </span>
        </div>

        <div ref={gridRef} className="experiment-grid lab-grid" id="lab-experiments">
          {visibleExperiments.map((exp) => (
            <ExperimentCard key={exp.id} exp={exp} {...imageViewer} />
          ))}
        </div>

        <div className="teaser reveal" style={{ marginTop: '80px' }}>
          <p>Try the typing test or generate a password.</p>
          <button className="back-link" data-cursor onClick={() => navigate('/playground', 'Tools')}>
            OPEN TOOLS →
          </button>
        </div>

        <footer>
          <span>© 2026 Adrian Perce</span>
        </footer>
      </div>
      {imageViewer.onViewImage && <dialog
        id="lab-image-dialog"
        className="tool-dialog lab-image-dialog"
        ref={dialogRef}
        aria-labelledby="lab-image-title"
        onClose={() => setPreview(null)}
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
        {preview?.image && (
          <>
            <div className="lab-image-full">
              <Image src={preview.image} alt={`Screenshot of ${preview.title}`} fill sizes="(max-width: 1192px) calc(100vw - 32px), 1160px" loading="eager" />
            </div>
            <div className="lab-image-caption">
              <h2 className="experiment-title" id="lab-image-title">{preview.title}</h2>
              <div className="lab-image-actions">
                <button className="project-link tool-dialog-close" type="button" onClick={() => dialogRef.current?.close()}>
                  Close <span aria-hidden="true">×</span>
                </button>
                <a className="project-link lab-image-original" href={preview.image} target="_blank" rel="noopener noreferrer">
                  Open original <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </>
        )}
      </dialog>}
    </div>
  );
}
