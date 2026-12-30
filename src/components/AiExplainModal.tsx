import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Square, RotateCcw, KeyRound, Loader2 } from 'lucide-react';
import { apiStream } from '../api';
import { Modal } from './ui';
import Markdown from './Markdown';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  intro?: string;
  body: any | null;
  width?: number;
}

/** 通用 AI 流式讲解弹窗：题目讲解 / 背记助记 / 学情建议 */
export default function AiExplainModal({ open, onClose, title, intro, body, width = 760 }: Props) {
  const nav = useNavigate();
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const reqKey = JSON.stringify(body || {});

  const run = async () => {
    if (!body) return;
    abortRef.current?.abort();
    const ctrl = new AbortController(); abortRef.current = ctrl;
    setText(''); setErr(''); setBusy(true);
    let acc = '';
    await apiStream('/api/ai/explain', body, {
      onDelta: (delta) => { acc += delta; setText(acc); },
      onError: (msg) => { setErr(msg || 'AI 暂时没有回应'); },
    }, ctrl.signal);
    setBusy(false);
  };

  useEffect(() => {
    if (open && body) run();
    if (!open) { abortRef.current?.abort(); setBusy(false); }
    return () => { abortRef.current?.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reqKey]);

  const stop = () => { abortRef.current?.abort(); setBusy(false); };

  return (
    <Modal open={open} onClose={onClose} title={title} width={width}>
      <div className="ai-explain">
        <div className="ai-explain-head">
          <div className="ai-orb"><Sparkles size={17} /></div>
          <div className="grow">
            <div className="strong">AI 讲解中 · 由 DeepSeek 驱动</div>
            <div className="tiny muted">{intro || 'AI 讲解用于启发思路，关键公式与结论请回到课本核对；不会替代你的独立思考。'}</div>
          </div>
          {busy && <button className="btn btn-ghost btn-sm" onClick={stop}><Square size={13} /> 停止</button>}
        </div>
        {err && !text && (
          <div className="ai-error">
            <div>{err}</div>
            <div className="row mt-2" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-sm" onClick={() => nav('/settings')}><KeyRound size={14} /> 去设置输入注册码</button>
              <button className="btn btn-soft btn-sm" onClick={run}><RotateCcw size={14} /> 重试</button>
            </div>
          </div>
        )}
        {!text && !err && <div className="ai-thinking"><Loader2 size={16} className="spin" /> 正在阅读题目与解析，组织讲解…</div>}
        {text && <div className="ai-answer"><Markdown>{text}</Markdown>{busy && <span className="ai-caret" />}</div>}
        {!busy && text && <div className="row mt-3" style={{ gap: 8, flexWrap: 'wrap' }}><button className="btn btn-soft btn-sm" onClick={run}><RotateCcw size={14} /> 重新生成</button><button className="btn btn-ghost btn-sm" onClick={onClose}>收起</button></div>}
      </div>
    </Modal>
  );
}
