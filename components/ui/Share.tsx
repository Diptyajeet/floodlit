'use client';
import { useEffect, useRef, useState } from 'react';
/** Shows the share card, then offers the picture and the link. */
export function Share({ card, link, title, className = 'ghost' }: { card: string; link: string; title: string; className?: string }) {
  const dlg = useRef<HTMLDialogElement>(null), [open, setOpen] = useState(false), [say, setSay] = useState(''), [blob, setBlob] = useState<Blob | null>(null), [url, setUrl] = useState('');
  useEffect(() => { if (!open) return; let on = true, u = ''; setSay(''); setBlob(null); setUrl(''); dlg.current?.showModal(); void fetch(card).then((r) => { if (!r.ok) throw new Error(); return r.blob(); }).then((b) => { if (!on) return; u = URL.createObjectURL(b); setBlob(b); setUrl(u); }).catch(() => { if (on) setSay('The picture could not be made. The link still works.'); }); return () => { on = false; if (u) URL.revokeObjectURL(u); }; }, [open, card]);
  const full = () => new URL(link, location.origin).href, file = () => new File([blob!], 'floodlit.png', { type: 'image/png' }), can = typeof navigator !== 'undefined' && !!blob && !!navigator.canShare?.({ files: [file()] });
  return <><button type="button" className={className} onClick={() => setOpen(true)}>Share</button><dialog ref={dlg} className="sharing" aria-label={`Share ${title}`} onClose={() => setOpen(false)}>{open ? <>
    <div className="share-pic">{url ? <img src={url} width={1200} height={630} alt={`Share card: ${title}`} /> : <p className="note">{say ? '' : 'Drawing the card…'}</p>}</div>
    <p className="actions">{can ? <button type="button" className="button" onClick={() => void navigator.share({ files: [file()], title, url: full() }).catch(() => undefined)}>Share…</button> : null}{url ? <a className="ghost" href={url} download="floodlit.png">Save the picture</a> : null}<button type="button" className="ghost" onClick={() => void navigator.clipboard.writeText(full()).then(() => setSay('Link copied.')).catch(() => setSay(full()))}>Copy the link</button><button type="button" className="ghost" onClick={() => dlg.current?.close()}>Close</button></p><p className="note" role="status">{say}</p></> : null}</dialog></>;
}
