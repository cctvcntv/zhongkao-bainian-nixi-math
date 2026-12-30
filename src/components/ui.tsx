import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Star, CheckCircle2, X, Loader2 } from 'lucide-react';

export function Stars({ n, size = 13 }: { n: number; size?: number }) {
  return (
    <span className="stars" title={`难度 ${n} / 5`} aria-label={`难度 ${n} 星`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} className={i <= n ? 'star on' : 'star'} fill={i <= n ? 'currentColor' : 'none'} strokeWidth={1.8} />)}
    </span>
  );
}

export function Ring({ value, size = 104, stroke = 9, color = 'var(--coral)', track = '#e9e2d5', children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dashoffset .7s cubic-bezier(.22,.8,.3,1)' }} />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

export function StatusDot({ status, size = 8 }: { status: string; size?: number }) {
  const cls = status === 'mastered' ? 'dot-green' : status === 'due' ? 'dot-red' : status === 'learning' || status === 'review' ? 'dot-amber' : 'dot-gray';
  return <span className={`dot ${cls}`} style={{ width: size, height: size }} />;
}

export function Badge({ children, tone = 'neutral', className = '' }: { children: React.ReactNode; tone?: 'neutral' | 'green' | 'amber' | 'red' | 'violet' | 'blue' | 'ink' | 'coral'; className?: string }) {
  return <span className={`badge badge-${tone} ${className}`}>{children}</span>;
}

export function Loading({ text = '加载中…' }: { text?: string }) {
  return <div className="loading"><Loader2 size={18} className="spin" /> {text}</div>;
}

export function Empty({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-art">文</div>
      <div className="empty-title">{title}</div>
      {desc && <div className="empty-desc">{desc}</div>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, width = 540 }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="modal" style={{ maxWidth: width }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">{title}</div>
          <button className="icon-btn" onClick={onClose} aria-label="关闭"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

type Toast = { id: number; text: string; tone?: 'default' | 'success' | 'info' };
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});
export function useToast() { return useContext(ToastCtx); }
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast['tone'] = 'default') => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, text, tone }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 2800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts">
        {list.map((t) => <div key={t.id} className={`toast toast-${t.tone}`}>{t.tone === 'success' && <CheckCircle2 size={16} />}<span>{t.text}</span></div>)}
      </div>
    </ToastCtx.Provider>
  );
}

export function Bar({ value, color = 'var(--coral)', height = 8, track = '#ece5d8' }: { value: number; color?: string; height?: number; track?: string }) {
  const v = Math.max(0, Math.min(1, value || 0));
  return <div className="bar" style={{ height, background: track }}><div className="bar-fill" style={{ width: `${v * 100}%`, background: color }} /></div>;
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <div className="page-title">{title}</div>
        {sub && <div className="page-sub">{sub}</div>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function StateBadge({ state, due }: { state: string; due?: boolean }) {
  if (due) return <Badge tone="red">待复习</Badge>;
  if (state === 'mastered') return <Badge tone="green">已掌握</Badge>;
  if (state === 'review') return <Badge tone="violet">复习中</Badge>;
  if (state === 'learning') return <Badge tone="amber">学习中</Badge>;
  return <Badge>未学</Badge>;
}
