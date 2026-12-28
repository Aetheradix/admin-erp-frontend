import { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import { downloadImageFile, resolveImageUrl } from '@/utils/imageUrl';
import { isPdfAsset } from '@/utils/storageMode';

interface ReceiptPreviewBoxProps {
  url?: string | null;
  filename?: string | null;
  mimetype?: string | null;
  title?: string;
  heightClassName?: string;
}

type PreviewKind = 'pdf' | 'image' | 'unknown';

interface ResolvedPreviewState {
  src: string;
  kind: PreviewKind;
  loading: boolean;
  failed: boolean;
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const [header, b64] = dataUrl.split(',');
    if (!b64) return null;
    const mimeMatch = header.match(/^data:([^;]+);base64/i);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

async function detectKindFromBlob(blob: Blob, fallbackHintIsPdf: boolean): Promise<PreviewKind> {
  const mime = (blob.type || '').toLowerCase();
  if (mime.includes('pdf')) return 'pdf';
  if (mime === 'image/svg+xml' || mime.includes('html')) return 'unknown';
  if (mime.startsWith('image/')) return 'image';

  try {
    const headerBuf = await blob.slice(0, 8).arrayBuffer();
    const bytes = new Uint8Array(headerBuf);
    // %PDF-
    if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
      return 'pdf';
    }
    // PNG / JPEG / GIF / WEBP
    if (
      (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) ||
      (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) ||
      (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) ||
      (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46)
    ) {
      return 'image';
    }
  } catch {
    // Ignore slice read failures
  }

  return fallbackHintIsPdf ? 'pdf' : 'unknown';
}

export function ReceiptPreviewBox({
  url,
  filename,
  mimetype,
  title = 'Receipt',
  heightClassName = 'h-[420px]',
}: ReceiptPreviewBoxProps) {
  const rawUrl = (url || '').trim();
  const resolvedPrimary = resolveImageUrl(rawUrl);
  const initialIsPdf = isPdfAsset(rawUrl, mimetype, filename);

  const [state, setState] = useState<ResolvedPreviewState>({
    src: resolvedPrimary,
    kind: initialIsPdf ? 'pdf' : 'image',
    loading: Boolean(rawUrl),
    failed: false,
  });

  useEffect(() => {
    if (!rawUrl) {
      setState({ src: '', kind: 'unknown', loading: false, failed: false });
      return;
    }

    let cancelled = false;
    let objectUrlToRevoke: string | null = null;
    const hintIsPdf = isPdfAsset(rawUrl, mimetype, filename);

    setState({
      src: resolvedPrimary,
      kind: hintIsPdf ? 'pdf' : 'image',
      loading: true,
      failed: false,
    });

    const loadPreview = async () => {
      // Handle data URLs safely (Chrome blocks data:application/pdf inside <iframe> unless converted to blob:)
      if (rawUrl.startsWith('data:')) {
        const converted = dataUrlToBlob(rawUrl);
        if (converted) {
          const kind = await detectKindFromBlob(converted, hintIsPdf);
          const typedBlob =
            kind === 'pdf' && !converted.type.includes('pdf')
              ? new Blob([converted], { type: 'application/pdf' })
              : converted;
          objectUrlToRevoke = URL.createObjectURL(typedBlob);
          if (!cancelled) {
            setState({ src: objectUrlToRevoke, kind, loading: false, failed: false });
          }
          return;
        }
      }

      if (rawUrl.startsWith('blob:')) {
        if (!cancelled) {
          setState({
            src: rawUrl,
            kind: hintIsPdf ? 'pdf' : 'image',
            loading: false,
            failed: false,
          });
        }
        return;
      }

      const candidates = Array.from(
        new Set(
          [resolvedPrimary, rawUrl.startsWith('http://') || rawUrl.startsWith('https://') ? rawUrl : ''].filter(
            Boolean
          )
        )
      );

      for (const candidate of candidates) {
        try {
          const response = await fetch(candidate);
          if (!response.ok) continue;

          const contentType = (response.headers.get('content-type') || '').toLowerCase();
          // Guard against HTML/SVG/active content pages
          if (
            contentType.includes('text/html') ||
            contentType.includes('javascript') ||
            contentType.includes('svg')
          ) {
            continue;
          }

          const rawBlob = await response.blob();
          const kind = await detectKindFromBlob(
            rawBlob,
            hintIsPdf || contentType.includes('pdf')
          );
          if (kind === 'unknown') {
            continue;
          }
          const finalBlob =
            kind === 'pdf' && !rawBlob.type.includes('pdf')
              ? new Blob([rawBlob], { type: 'application/pdf' })
              : rawBlob;

          objectUrlToRevoke = URL.createObjectURL(finalBlob);
          if (!cancelled) {
            setState({ src: objectUrlToRevoke, kind, loading: false, failed: false });
          }
          return;
        } catch {
          // Try next candidate or fall back to direct URL rendering
        }
      }

      if (!cancelled) {
        setState({
          src: resolvedPrimary,
          kind: hintIsPdf ? 'pdf' : 'image',
          loading: false,
          failed: false,
        });
      }
    };

    loadPreview();

    return () => {
      cancelled = true;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [rawUrl, resolvedPrimary, mimetype, filename]);

  if (!rawUrl) {
    return (
      <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-subtle/40 py-8 px-4 text-center text-xs text-muted font-medium">
        No receipt file was uploaded with this record.
      </div>
    );
  }

  const handleDownload = () => {
    const baseName = (filename || title || 'receipt')
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, '-');
    const hasExt = /\.[a-z0-9]{2,5}$/i.test(baseName);
    const outName = hasExt ? baseName : `${baseName}.${state.kind === 'pdf' ? 'pdf' : 'jpg'}`;
    downloadImageFile(state.src || rawUrl, outName);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
          {state.kind === 'pdf' ? <FileText size={14} className="text-red-500" /> : <ImageIcon size={14} className="text-blue-600" />}
          <span>{state.kind === 'pdf' ? 'PDF Receipt' : 'Image Receipt'}</span>
        </span>
        <div className="flex items-center gap-2">
          <a
            href={resolvedPrimary || state.src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-surface-subtle text-foreground hover:bg-slate-200 transition-colors">
            <ExternalLink size={13} />
            Open Full View
          </a>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-white hover:opacity-90 transition-opacity cursor-pointer">
            <Download size={13} />
            Download
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border-subtle bg-slate-50 overflow-hidden relative">
        {state.loading ? (
          <div className={`${heightClassName} flex flex-col items-center justify-center gap-2 text-xs text-muted`}>
            <Loader2 size={22} className="animate-spin text-primary" />
            <span>Loading receipt preview...</span>
          </div>
        ) : state.failed ? (
          <div className="p-8 text-center flex flex-col items-center gap-2 text-xs text-muted">
            <ImageIcon size={24} className="text-slate-400" />
            <span>
              Direct inline preview unavailable — use <strong>Open Full View</strong> or{' '}
              <strong>Download</strong> above.
            </span>
          </div>
        ) : state.kind === 'pdf' ? (
          <object
            data={`${state.src}#view=FitH`}
            type="application/pdf"
            className={`w-full ${heightClassName} bg-white`}>
            <iframe
              title={`${title} PDF Preview`}
              src={state.src}
              className={`w-full ${heightClassName} border-0 bg-white`}
            />
          </object>
        ) : (
          <a
            href={resolvedPrimary || state.src}
            target="_blank"
            rel="noopener noreferrer"
            className="block p-3 text-center">
            <img
              src={state.src}
              alt={`${title} preview`}
              onError={() => setState((prev) => ({ ...prev, failed: true }))}
              className="max-h-[420px] mx-auto rounded-xl object-contain"
            />
          </a>
        )}
      </div>
    </div>
  );
}

