'use client';

import React from 'react';
import { usePageTransition } from './PageTransitionContext';

export const MenuOverlay: React.FC = () => {
  const { navigate, isMenuOpen, toggleMenu } = usePageTransition();

  const handleNav = (href: string, label: string, scrollTargetId?: string) => {
    toggleMenu(false);
    navigate(href, label, scrollTargetId);
  };

  return (
    <div className={`menu-overlay ${isMenuOpen ? 'open' : ''}`} id="menuOverlay">
      <div className="container">
        <nav className="menu-list">
          <button onClick={() => handleNav('/', 'Selected Work', 'work-list')} data-cursor>
            Work
          </button>
          <button onClick={() => handleNav('/about', 'About')} data-cursor>
            About
          </button>
          <button onClick={() => handleNav('/lab', 'R&D')} data-cursor>
            R&D
          </button>
          <button onClick={() => handleNav('/playground', 'Playground')} data-cursor>
            Playground
          </button>
          <button onClick={() => handleNav('/', 'Contact', 'contact')} data-cursor>
            Contact
          </button>
        </nav>
        <button
          className="menu-back-top"
          onClick={() => handleNav('/', 'Home')}
          data-cursor
        >
          ← Return Home
        </button>
        <div className="menu-meta">
          <span>Batangas, PH — Remote</span>
          <span>Available for work</span>
        </div>
      </div>
    </div>
  );
};
