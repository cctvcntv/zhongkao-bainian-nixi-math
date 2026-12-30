// 轻量 Markdown 渲染（不引入额外依赖）：支持标题、粗体、斜体、行内代码、代码块、列表、引用与段落
import React from 'react';

function inline(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let last = 0; let m; let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) out.push(<strong key={`${keyPrefix}-b${i}`}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('`')) out.push(<code key={`${keyPrefix}-c${i}`}>{tok.slice(1, -1)}</code>);
    else out.push(<em key={`${keyPrefix}-i${i}`}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length; i += 1;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function Markdown({ children, className = '' }: { children: string; className?: string }) {
  const lines = String(children || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0; let key = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line.trim())) {
      const code: string[] = []; i += 1;
      while (i < lines.length && !/^```/.test(lines[i].trim())) { code.push(lines[i]); i += 1; }
      i += 1;
      blocks.push(<pre key={`k${key++}`} className="md-pre"><code>{code.join('\n')}</code></pre>);
      continue;
    }
    if (!line.trim()) { i += 1; continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1].length;
      const content = inline(h[2], `h${key}`);
      if (level <= 2) blocks.push(<h3 key={`k${key++}`} className="md-h">{content}</h3>);
      else if (level === 3) blocks.push(<h4 key={`k${key++}`} className="md-h4">{content}</h4>);
      else blocks.push(<h5 key={`k${key++}`} className="md-h5">{content}</h5>);
      i += 1; continue;
    }
    if (/^\s*([-*+])\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*+])\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*+]\s+/, '')); i += 1; }
      blocks.push(<ul key={`k${key++}`} className="md-ul">{items.map((t, j) => <li key={j}>{inline(t, `u${key}-${j}`)}</li>)}</ul>);
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i += 1; }
      blocks.push(<ol key={`k${key++}`} className="md-ol">{items.map((t, j) => <li key={j}>{inline(t, `o${key}-${j}`)}</li>)}</ol>);
      continue;
    }
    if (/^\s*>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) { quote.push(lines[i].replace(/^\s*>\s?/, '')); i += 1; }
      blocks.push(<blockquote key={`k${key++}`} className="md-quote">{inline(quote.join(' '), `q${key}`)}</blockquote>);
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { blocks.push(<hr key={`k${key++}`} className="md-hr" />); i += 1; continue; }
    const para: string[] = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4})\s|^\s*[-*+]\s|^\s*\d+[.)]\s|^```|^\s*>/.test(lines[i])) { para.push(lines[i]); i += 1; }
    blocks.push(<p key={`k${key++}`} className="md-p">{para.map((l, j) => <React.Fragment key={j}>{j > 0 && <br />}{inline(l, `p${key}-${j}`)}</React.Fragment>)}</p>);
  }
  return <div className={`md ${className}`}>{blocks}</div>;
}
