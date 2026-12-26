import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  ScanLine,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { scanIngredientsApi } from '../../lib/api';
import { dateOffsetIso } from '../../lib/storage';
import type { IngredientCategory } from '../../types';
import { Badge, Button } from '../ui/Shared';

const CATEGORIES: IngredientCategory[] = ['Vegetables', 'Fruits', 'Dairy', 'Grains', 'Spices', 'Meat', 'Seafood', 'Bakery', 'Other'];

interface DetectedItem {
  name: string;
  confidence?: number;
  category: IngredientCategory;
  estimatedQuantity?: string;
}

export function ScannerView() {
  const {
    t,
    addKitchenItem,
    addScanRecord,
    scanHistory,
    setPendingScanIngredients,
    navigate,
    notify,
    apiHealth,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string>('');
  const [detected, setDetected] = useState<DetectedItem[]>([]);
  const [manualName, setManualName] = useState('');
  const [manualCategory, setManualCategory] = useState<IngredientCategory>('Vegetables');

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError('');
    setApiError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera API is not supported on this browser. Please upload a photo instead.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setPreviewUrl(null);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch (err) {
      setCameraError(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Camera permission denied. Enable camera access in browser/Android Settings or upload a photo.'
          : 'Could not open camera on this device. Please use gallery upload below.',
      );
    }
  };

  const captureFrame = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 1024;
    canvas.height = videoRef.current.videoHeight || 768;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    stopCamera();
    setPreviewUrl(dataUrl);
    setDetected([]);
    setApiError(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please select a valid image file (JPEG, PNG, or WebP).', 'error');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      notify('Image must be smaller than 6 MB.', 'error');
      return;
    }
    stopCamera();
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(String(reader.result));
      setDetected([]);
      setApiError(null);
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async () => {
    if (!previewUrl) return;
    setScanning(true);
    setApiError(null);
    setSummary('');
    const { data, error } = await scanIngredientsApi(previewUrl);
    setScanning(false);

    if (error || !data) {
      // Honest error handling: NEVER pretend an image was analyzed!
      setApiError(error?.message || t.scanner.aiUnavailable);
      return;
    }

    const items = data.result.ingredients || [];
    setDetected(items);
    setSummary(data.result.dishSummary || data.result.notes || 'Analysis complete.');
    addScanRecord({
      imageDataUrl: previewUrl,
      detectedItems: items,
      summary: data.result.dishSummary || 'AI Vision Scan',
      source: 'ai_vision',
    });
    notify(`Identified ${items.length} ingredient(s) via ${data.provider.toUpperCase()}`, 'success');
  };

  const addManualItem = (e: React.FormEvent) => {
    e.preventDefault();
    const name = manualName.trim();
    if (!name) return;
    setDetected((prev) => [...prev, { name, category: manualCategory }]);
    setManualName('');
  };

  const commitToKitchen = () => {
    if (!detected.length) return;
    detected.forEach((item) => {
      addKitchenItem({
        name: item.name,
        category: item.category,
        quantity: 1,
        unit: 'pcs',
        purchaseDate: dateOffsetIso(0),
        expiryDate: dateOffsetIso(7),
        source: previewUrl && !apiError ? 'scanner' : 'manual',
      });
    });
    if (previewUrl) {
      addScanRecord({
        imageDataUrl: previewUrl,
        detectedItems: detected,
        summary: summary || 'Added manually from scanner',
        source: apiError ? 'manual' : 'ai_vision',
      });
    }
    notify(`Added ${detected.length} ingredient(s) to My Kitchen!`, 'success');
    navigate('kitchen');
  };

  const sendToGenerator = () => {
    if (!detected.length) return;
    setPendingScanIngredients(detected.map((d) => d.name));
    navigate('generator');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl">
          {t.scanner.title}
        </h1>
        <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
          {t.scanner.subtitle}
        </p>
      </div>

      {!apiHealth?.aiConfigured && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest-200 bg-forest-50/90 p-3.5 text-xs text-forest-900 dark:border-forest-800 dark:bg-forest-900/60 dark:text-cream-100">
          <div className="flex items-start gap-2.5 flex-1 min-w-[200px]">
            <Sparkles size={16} className="mt-0.5 shrink-0 text-forest-600 dark:text-saffron-400" />
            <span>
              <strong>Want auto photo scanning?</strong> Add your free Gemini API key in Settings → AI Connection, or tap ingredients manually below.
            </span>
          </div>
          <Button size="sm" variant="secondary" onClick={() => navigate('settings')}>
            Connect Live AI
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Viewfinder Card */}
        <div className="lg:col-span-3 space-y-4">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-forest-950 shadow-elevated ring-1 ring-forest-800">
            {/* Corner scan brackets */}
            <div className="pointer-events-none absolute inset-6 z-20">
              <div className="absolute left-0 top-0 h-8 w-8 rounded-tl-xl border-l-4 border-t-4 border-saffron-400" />
              <div className="absolute right-0 top-0 h-8 w-8 rounded-tr-xl border-r-4 border-t-4 border-saffron-400" />
              <div className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-xl border-b-4 border-l-4 border-saffron-400" />
              <div className="absolute bottom-0 right-0 h-8 w-8 rounded-br-xl border-b-4 border-r-4 border-saffron-400" />
              {scanning && (
                <div className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_16px_rgba(52,211,153,0.9)] animate-scan-line" />
              )}
            </div>

            {cameraActive ? (
              <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
            ) : previewUrl ? (
              <>
                <img src={previewUrl} alt="Captured food" className="h-full w-full object-cover" />
                {detected.length > 0 && (
                  <div className="absolute inset-x-4 bottom-4 z-20 flex flex-wrap gap-1.5">
                    {detected.map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-full bg-forest-950/85 px-3 py-1 text-xs font-semibold text-cream-50 ring-1 ring-saffron-400/50 backdrop-blur"
                      >
                        {item.name}
                        {item.confidence !== undefined && (
                          <span className="text-saffron-400">{Math.round(item.confidence * 100)}%</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center text-cream-100">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-800/80 text-saffron-400">
                  <ScanLine size={32} />
                </div>
                <p className="font-display text-xl font-semibold">Point & Scan Ingredients</p>
                <p className="mt-1 max-w-xs text-xs text-forest-200">
                  Capture vegetables, fruits, spices, or pantry items with good natural lighting.
                </p>
              </div>
            )}

            {scanning && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-forest-950/50 backdrop-blur-[2px]">
                <div className="flex items-center gap-2.5 rounded-2xl bg-forest-900 px-5 py-3 text-sm font-semibold text-cream-50 shadow-elevated">
                  <Loader2 size={18} className="animate-spin text-saffron-400" /> Analyzing via AI Vision...
                </div>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>{cameraError}</span>
            </div>
          )}

          {apiError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-600" />
              <div>
                <div className="font-bold">AI Vision Analysis Unavailable</div>
                <p className="mt-0.5 leading-relaxed">{apiError}</p>
                <p className="mt-1 font-medium">
                  No fake results were generated. Add the ingredients you see manually on the right.
                </p>
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-wrap gap-2.5">
            {!cameraActive ? (
              <Button onClick={startCamera}>
                <Camera size={16} /> {t.scanner.openCamera}
              </Button>
            ) : (
              <>
                <Button variant="saffron" onClick={captureFrame}>
                  <Camera size={16} /> {t.scanner.capture}
                </Button>
                <Button variant="outline" onClick={stopCamera}>
                  <X size={16} /> Stop Camera
                </Button>
              </>
            )}

            <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
              <ImagePlus size={16} /> {t.scanner.uploadGallery}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
            />

            {previewUrl && (
              <Button onClick={analyzeImage} disabled={scanning}>
                {scanning ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {t.scanner.analyze}
              </Button>
            )}
            {previewUrl && (
              <Button
                variant="ghost"
                onClick={() => {
                  setPreviewUrl(null);
                  setDetected([]);
                  setApiError(null);
                  setSummary('');
                }}
              >
                <RefreshCw size={15} /> Reset
              </Button>
            )}
          </div>
        </div>

        {/* Detected + Manual Correction Panel */}
        <div className="lg:col-span-2 space-y-4">
          <div className="kitchen-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-forest-950 dark:text-cream-50">
                {t.scanner.detectedIngredients}
              </h2>
              <Badge tone="green">{detected.length}</Badge>
            </div>

            {summary && (
              <p className="rounded-xl bg-forest-50 p-3 text-xs text-forest-800 dark:bg-forest-900/60 dark:text-forest-200">
                {summary}
              </p>
            )}

            <form onSubmit={addManualItem} className="flex gap-2">
              <input
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Type ingredient (e.g. Tomato)..."
                className="min-w-0 flex-1 rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
              />
              <select
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value as IngredientCategory)}
                className="rounded-xl border border-cream-300 bg-cream-50 px-2 py-2 text-xs font-medium dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <Button type="submit" size="sm" aria-label="Add ingredient">
                <Plus size={16} />
              </Button>
            </form>

            {detected.length === 0 ? (
              <div className="rounded-xl border border-dashed border-cream-300 p-6 text-center text-xs text-forest-600/75 dark:border-forest-700 dark:text-forest-300/70">
                Scan a photo with AI or type ingredients above to add them to your pantry or generate recipes.
              </div>
            ) : (
              <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {detected.map((item, idx) => (
                  <li
                    key={`${item.name}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-cream-100 px-3 py-2 dark:bg-forest-900/70"
                  >
                    <input
                      value={item.name}
                      onChange={(e) =>
                        setDetected((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)),
                        )
                      }
                      className="min-w-0 flex-1 bg-transparent text-sm font-medium focus:outline-none"
                    />
                    {item.confidence !== undefined && (
                      <Badge tone="green">{Math.round(item.confidence * 100)}%</Badge>
                    )}
                    <Badge tone="cream">{item.category}</Badge>
                    <button
                      onClick={() => setDetected((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700"
                      aria-label="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid gap-2 pt-1">
              <Button onClick={commitToKitchen} disabled={detected.length === 0}>
                <Check size={16} /> {t.scanner.addToKitchen}
              </Button>
              <Button variant="secondary" onClick={sendToGenerator} disabled={detected.length === 0}>
                <Sparkles size={16} /> {t.scanner.generateRecipes}
              </Button>
            </div>
          </div>

          {scanHistory.length > 0 && (
            <div className="kitchen-card p-5 space-y-3">
              <h3 className="font-display text-base font-bold">{t.scanner.scanHistory}</h3>
              <div className="space-y-2.5 max-h-56 overflow-y-auto">
                {scanHistory.map((rec) => (
                  <div key={rec.id} className="flex items-center gap-3 rounded-xl bg-cream-100 p-2 dark:bg-forest-900/60">
                    <img src={rec.imageDataUrl} alt="Scan" className="h-12 w-12 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">{rec.summary}</div>
                      <div className="text-[11px] text-forest-600/75 dark:text-forest-300">
                        {rec.detectedItems.length} items · {rec.source === 'ai_vision' ? 'AI Vision' : 'Manual'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
