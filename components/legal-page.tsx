import type { ReactNode } from 'react';
import { TabbyMark } from './tabby-cat';
import './tabby.css';

export default function LegalPage({ title, summary, children }: { title: string; summary: string; children: ReactNode }) {
  return <main className="tb tb-legal">
    <header><a className="tb-logo" href="/"><TabbyMark /> tabby</a></header>
    <article>
      <h1>{title}</h1>
      <p className="tb-legal-date">Last updated December 30, 2026</p>
      <p className="tb-legal-summary">{summary}</p>
      {children}
    </article>
    <footer><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/">Back to Tabby</a></footer>
  </main>;
}
