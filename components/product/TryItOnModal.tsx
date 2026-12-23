"use client";

import React, { useEffect, useRef, useState } from 'react';
import { useToast } from '@/lib/context/ToastContext';
import { getTryOnZone, type TryOnModel } from '@/lib/tryOnModels';
import { getOutfitsForZone } from '@/lib/tryOnOutfits';

interface TryItOnModalProps {
  isOpen: boolean;
  onClose: () => void;
  productTitle: string;
  productImageUrl: string;
  category?: string | null;
}

const MAX_UPLOAD_EDGE = 1024;

/** Shrinks a phone photo to a ~1280px JPEG so the upload stays far below Vercel's request-size limit. Falls back to the original if the browser can't decode it. */
async function downscaleImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_UPLOAD_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    return blob ? new File([blob], 'selfie.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}

const STAGES = [
  { at: 0, icon: 'photo_camera', text: 'Preparing your photo' },
  { at: 4, icon: 'diamond', text: 'Studying the jewellery details' },
  { at: 9, icon: 'face_retouching_natural', text: 'Fitting it on you' },
  { at: 16, icon: 'light_mode', text: 'Matching light, shadows & shine' },
  { at: 25, icon: 'auto_awesome', text: 'Adding the final touches' },
  { at: 40, icon: 'hourglass_top', text: 'Almost there — taking a little longer than usual' },
];

/** Animated "AI is working" state: shimmering selfie, scan line, sparkles, staged messages and an eased progress bar. */
function TryOnLoader({ selfiePreview, productImageUrl, withOutfit }: { selfiePreview: string | null; productImageUrl: string; withOutfit: boolean }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setSeconds((Date.now() - start) / 1000), 250);
    return () => clearInterval(id);
  }, []);

  // Eases toward 92% so the bar keeps moving but never claims to be finished early
  const progress = Math.round(92 * (1 - Math.exp(-seconds / 14)));
  const stages = withOutfit ? STAGES.map((s) => (s.at === 9 ? { ...s, icon: 'checkroom', text: 'Dressing you in your chosen outfit' } : s)) : STAGES;
  const stage = [...stages].reverse().find((s) => seconds >= s.at) ?? stages[0];

  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <style>{`
        @keyframes tryon-scan { 0% { top: -10%; } 100% { top: 100%; } }
        @keyframes tryon-shimmer { 0% { transform: translateX(-120%); } 100% { transform: translateX(120%); } }
        @keyframes tryon-twinkle { 0%, 100% { opacity: 0; transform: scale(0.4) rotate(0deg); } 50% { opacity: 1; transform: scale(1) rotate(90deg); } }
        @keyframes tryon-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        @keyframes tryon-fade { 0% { opacity: 0; transform: translateY(6px); } 100% { opacity: 1; transform: translateY(0); } }
        @media (prefers-reduced-motion: reduce) { .tryon-anim { animation: none !important; } }
      `}</style>

      <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-secondary/40 bg-surface-container-low">
        {selfiePreview && (
          <img src={selfiePreview} alt="" className="w-full h-full object-cover scale-105 blur-[3px] brightness-90" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-transparent to-primary/30" />

        {/* shimmer sweep */}
        <div
          className="tryon-anim absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent -skew-x-12"
          style={{ animation: 'tryon-shimmer 2.2s ease-in-out infinite' }}
        />
        {/* scan line */}
        <div
          className="tryon-anim absolute left-0 right-0 h-16 bg-gradient-to-b from-transparent via-[#D4AF6A]/45 to-transparent border-b border-[#D4AF6A]/70"
          style={{ animation: 'tryon-scan 2.8s linear infinite' }}
        />
        {/* sparkles */}
        {[
          ['12%', '18%', '0s'],
          ['78%', '24%', '0.5s'],
          ['26%', '68%', '1s'],
          ['70%', '74%', '1.5s'],
          ['48%', '40%', '0.8s'],
        ].map(([left, top, delay], i) => (
          <span
            key={i}
            className="tryon-anim material-symbols-outlined absolute text-[22px] text-[#F5DFA3] drop-shadow"
            style={{ left, top, animation: `tryon-twinkle 2s ease-in-out ${delay} infinite` }}
          >
            auto_awesome
          </span>
        ))}

        {/* the jewellery being fitted */}
        <div
          className="tryon-anim absolute bottom-3 left-3 flex items-center gap-2 bg-surface/90 backdrop-blur-sm rounded-full pl-1 pr-3 py-1 shadow-md"
          style={{ animation: 'tryon-float 2.4s ease-in-out infinite' }}
        >
          <img src={productImageUrl} alt="" className="w-8 h-8 rounded-full object-cover border border-outline-variant/40" />
          <span className="font-label-sm text-label-sm text-primary">Fitting on you…</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <p
            key={stage.text}
            className="tryon-anim flex items-center gap-2 font-label-md text-label-md text-primary"
            style={{ animation: 'tryon-fade 0.4s ease-out' }}
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">{stage.icon}</span>
            {stage.text}
          </p>
          <span className="font-label-sm text-label-sm text-on-surface-variant tabular-nums">{progress}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-surface-container overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#D4AF6A] to-[#B99A62] transition-[width] duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="font-body-sm text-body-sm text-outline">
          Creating a realistic preview takes about 15–30 seconds. Please keep this window open.
        </p>
      </div>
    </div>
  );
}

export default function TryItOnModal({ isOpen, onClose, productTitle, productImageUrl, category }: TryItOnModalProps) {
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [resultError, setResultError] = useState<string | null>(null);
  const [resultHint, setResultHint] = useState(false);
  const [adjustOutfit, setAdjustOutfit] = useState(true);
  const [resultAdjusted, setResultAdjusted] = useState(false);
  const [selectedOutfitId, setSelectedOutfitId] = useState<string | null>(null);
  const [resultOutfitId, setResultOutfitId] = useState<string | null>(null);
  const [processingWithOutfit, setProcessingWithOutfit] = useState(false);
  // Only outfits whose picture actually loads are offered
  const [availableOutfitIds, setAvailableOutfitIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraRequestRef = useRef(0);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  // Only models whose image file actually loads are offered
  const [availableModelIds, setAvailableModelIds] = useState<string[]>([]);
  // Bumped on every new photo choice so a slow model download can't overwrite a newer one
  const modelRequestRef = useRef(0);
  const { showToast } = useToast();

  // Show the webcam stream once its <video> element exists
  useEffect(() => {
    if (isCameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [isCameraOpen]);

  // Never leave the webcam light on if the modal unmounts
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (!isOpen) return null;

  const tryOnZone = getTryOnZone(category, productTitle);
  const visibleModelCount = tryOnZone.models.filter((m) => availableModelIds.includes(m.id)).length;
  const hasModels = visibleModelCount > 0;
  const zoneOutfits = getOutfitsForZone(tryOnZone.zone);
  const visibleOutfits = zoneOutfits.filter((o) => availableOutfitIds.includes(o.id));
  const isOwnPhoto = Boolean(selfiePreview) && !selectedModelId;
  const activeOutfit = isOwnPhoto ? (visibleOutfits.find((o) => o.id === selectedOutfitId) ?? null) : null;

  const stopCamera = () => {
    cameraRequestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setIsCameraOpen(false);
    setIsStartingCamera(false);
  };

  const applyPhoto = (file: File) => {
    modelRequestRef.current += 1;
    setIsLoadingModel(false);
    setSelectedModelId(null);
    setSelfieFile(file);
    setResultImage(null);
    setResultError(null);
    setResultHint(false);
    const reader = new FileReader();
    reader.onload = () => setSelfiePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please upload a valid image file.', 'error');
      return;
    }

    applyPhoto(file);
  };

  const handleTakePhoto = async () => {
    // Live camera inside the page on every device. Where the browser can't offer it (e.g. plain http on a phone),
    // fall back to the phone's own camera app via the capture input.
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }

    const requestId = ++cameraRequestRef.current;
    setIsStartingCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      if (requestId !== cameraRequestRef.current) {
        // closed or cancelled while the browser was asking for permission
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setIsCameraOpen(true);
    } catch (err) {
      if (requestId !== cameraRequestRef.current) return;
      const name = err instanceof DOMException ? err.name : '';
      showToast(
        name === 'NotAllowedError' || name === 'SecurityError'
          ? 'Camera access was blocked. Allow the camera in your browser, or upload a photo instead.'
          : name === 'NotFoundError' || name === 'OverconstrainedError'
            ? 'No camera found on this device. Please upload a photo instead.'
            : 'Could not start the camera. Please upload a photo instead.',
        'error'
      );
    } finally {
      if (requestId === cameraRequestRef.current) setIsStartingCamera(false);
    }
  };

  const handleCapture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    // Same centre square the customer sees in the preview, mirrored like the preview
    const size = Math.min(video.videoWidth, video.videoHeight);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, (video.videoWidth - size) / 2, (video.videoHeight - size) / 2, size, size, 0, 0, size, size);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    stopCamera();
    if (!blob) {
      showToast('Could not capture the photo. Please try again.', 'error');
      return;
    }
    applyPhoto(new File([blob], 'selfie.jpg', { type: 'image/jpeg' }));
  };

  const handleReset = () => {
    stopCamera();
    modelRequestRef.current += 1;
    setIsLoadingModel(false);
    setSelectedModelId(null);
    setSelfieFile(null);
    setSelfiePreview(null);
    setResultImage(null);
    setResultError(null);
    setResultHint(false);
    setResultAdjusted(false);
    setResultOutfitId(null);
    setSelectedOutfitId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleModelSelect = async (model: TryOnModel) => {
    const requestId = ++modelRequestRef.current;
    stopCamera();
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    setSelectedModelId(model.id);
    setSelfiePreview(model.imageUrl);
    setSelfieFile(null);
    setResultError(null);
    setResultHint(false);
    setIsLoadingModel(true);

    try {
      const res = await fetch(model.imageUrl);
      const blob = await res.blob();
      if (!res.ok || !blob.type.startsWith('image/')) throw new Error('Model image unavailable');
      if (requestId !== modelRequestRef.current) return;
      const extension = blob.type.split('/')[1].replace('jpeg', 'jpg');
      setSelfieFile(new File([blob], `${model.id}.${extension}`, { type: blob.type }));
    } catch {
      if (requestId !== modelRequestRef.current) return;
      handleReset();
      showToast('Could not load that model. Please pick another or upload your photo.', 'error');
    } finally {
      if (requestId === modelRequestRef.current) setIsLoadingModel(false);
    }
  };

  const handleClose = () => {
    handleReset();
    setIsProcessing(false);
    onClose();
  };

  const handleContinue = async () => {
    if (!selfieFile) return;
    setIsProcessing(true);
    setResultImage(null);
    setResultError(null);
    setResultHint(false);
    setResultAdjusted(false);
    setResultOutfitId(null);
    const sendOutfitId = activeOutfit?.id ?? null;
    setProcessingWithOutfit(sendOutfitId !== null);

    // Preset models are already bare, so only a customer's own photo ever needs the outfit adjustment
    const sendAdjust = adjustOutfit && !sendOutfitId && !selectedModelId && tryOnZone.adjustLabel !== null;

    try {
      const formData = new FormData();
      formData.append('selfie', await downscaleImage(selfieFile));
      formData.append('productImageUrl', productImageUrl);
      formData.append('productTitle', productTitle.slice(0, 200));
      if (category) formData.append('category', category);
      if (sendOutfitId) formData.append('outfitId', sendOutfitId);
      if (sendAdjust) formData.append('adjustOutfit', '1');

      // A little longer than the server's own 60s ceiling, so the server's message wins when it has one
      const res = await fetch('/api/try-on', { method: 'POST', body: formData, signal: AbortSignal.timeout(75_000) });
      const data = await res.json().catch(() => null); // proxies can answer with HTML (e.g. 413 / 504)

      if (!res.ok || !data?.image) {
        setResultHint(Boolean(data?.suggestModel));
        throw new Error(
          data?.error ||
            (res.status === 413
              ? 'That photo is too large. Please use a smaller photo.'
              : res.status === 504
                ? 'The try-on took too long. Please try again.'
                : 'Could not generate your try-on. Please try again.')
        );
      }

      setResultImage(data.image as string);
      setResultAdjusted(sendAdjust && data.adjusted === true);
      setResultOutfitId(sendOutfitId);
      showToast('Your try-on is ready!', 'success');
    } catch (err) {
      const message =
        err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')
          ? 'The try-on took too long. Please try again.'
          : err instanceof TypeError
            ? 'Network problem. Please check your connection and try again.'
            : (err instanceof Error && err.message) || 'Could not generate your try-on. Please try again.';
      setResultError(message);
      showToast(message, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleChangeLook = () => {
    setResultImage(null);
    setResultError(null);
    setResultHint(false);
    setResultAdjusted(false);
    setResultOutfitId(null);
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const filename = `${productTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') || 'try-on'}-preview.png`;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 bg-primary/50 backdrop-blur-sm z-[300] flex items-center justify-center p-4" onClick={handleClose}>
      <div
        className="bg-surface rounded-2xl border border-outline-variant/40 shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-outline-variant/30">
          <div>
            <h3 className="font-headline-sm text-headline-sm text-primary">Try It On</h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">See {productTitle} on you, powered by AI</p>
          </div>
          <button
            onClick={handleClose}
            aria-label="Close"
            className="p-1.5 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Upload / Preview Area */}
          {isProcessing ? (
            <TryOnLoader selfiePreview={selfiePreview} productImageUrl={productImageUrl} withOutfit={processingWithOutfit} />
          ) : isCameraOpen ? (
            <div className="space-y-2">
              <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-secondary/40 bg-black">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover [transform:scaleX(-1)]" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-6 p-4 bg-gradient-to-t from-black/50 to-transparent">
                  <button
                    type="button"
                    onClick={stopCamera}
                    aria-label="Cancel camera"
                    className="w-10 h-10 rounded-full bg-surface/90 text-primary flex items-center justify-center shadow-sm hover:bg-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-[20px]">close</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCapture}
                    aria-label="Take photo"
                    className="w-16 h-16 rounded-full bg-surface border-4 border-secondary shadow-lg hover:scale-105 active:scale-95 transition-transform"
                  />
                  <span className="w-10" aria-hidden="true" />
                </div>
              </div>
              <p className="font-body-sm text-body-sm text-outline text-center">
                Look straight at the camera, or show your hand, then tap the round button.
              </p>
            </div>
          ) : resultImage ? (
            <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-outline-variant/40 bg-surface-container-low">
              <img src={resultImage} alt={`${productTitle} try-on preview`} className="w-full h-full object-cover" />
              <button
                onClick={handleReset}
                className="absolute top-2 right-2 bg-surface/90 backdrop-blur-sm text-primary rounded-full w-8 h-8 flex items-center justify-center shadow-sm hover:bg-surface transition-colors"
                aria-label="Try another photo"
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
              </button>
            </div>
          ) : selfiePreview ? (
            <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-outline-variant/40 bg-surface-container-low">
              <img
                src={selfiePreview}
                alt={tryOnZone.models.find((m) => m.id === selectedModelId)?.alt ?? 'Your selfie'}
                className="w-full h-full object-cover"
              />
              <button
                onClick={handleReset}
                className="absolute top-2 right-2 bg-surface/90 backdrop-blur-sm text-primary rounded-full w-8 h-8 flex items-center justify-center shadow-sm hover:bg-surface transition-colors"
                aria-label="Remove photo"
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full aspect-square rounded-xl border-2 border-dashed border-outline-variant/60 bg-surface-container-low hover:border-secondary hover:bg-surface-container transition-colors flex flex-col items-center justify-center gap-2 text-on-surface-variant"
            >
              <span className="material-symbols-outlined text-[40px] text-secondary">add_a_photo</span>
              <span className="font-label-md text-label-md">Upload or Take a Photo</span>
              <span className="font-body-sm text-body-sm text-outline px-6 text-center">
                Face the camera directly, or show your hand in good lighting for the most accurate fit.
              </span>
            </button>
          )}

          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          {/* Phones: opens the camera app directly */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={handleFileChange}
            className="hidden"
          />

          {!isCameraOpen && (!selfiePreview || (selectedModelId && !resultImage && !isProcessing)) && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="border border-secondary text-secondary hover:bg-secondary-container/20 py-3 rounded-full font-label-lg text-label-lg uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">upload</span>
                Choose Photo
              </button>
              <button
                type="button"
                onClick={handleTakePhoto}
                disabled={isStartingCamera || isLoadingModel}
                className="border border-secondary text-secondary hover:bg-secondary-container/20 py-3 rounded-full font-label-lg text-label-lg uppercase tracking-wider transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-wait"
              >
                <span className={`material-symbols-outlined text-[18px] ${isStartingCamera ? 'animate-spin' : ''}`}>
                  {isStartingCamera ? 'progress_activity' : 'photo_camera'}
                </span>
                Take Photo
              </button>
            </div>
          )}

          {/* Loads each outfit picture once, so only outfits that really exist are offered */}
          <div className="hidden" aria-hidden="true">
            {zoneOutfits.map((o) => (
              <img
                key={o.id}
                src={o.imageUrl}
                alt=""
                onLoad={() => setAvailableOutfitIds((ids) => (ids.includes(o.id) ? ids : [...ids, o.id]))}
              />
            ))}
          </div>

          {isOwnPhoto && visibleOutfits.length > 0 && !resultImage && !isProcessing && !isCameraOpen && (
            <div className="space-y-3">
              <div>
                <p className="font-label-md text-label-md uppercase tracking-wider text-primary">Choose your look</p>
                <p className="font-body-sm text-body-sm text-outline">
                  Optional. Wear one of our outfits so the jewellery shows beautifully.
                </p>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-1 snap-x [scrollbar-width:thin]" role="radiogroup" aria-label="Outfit">
                <button
                  type="button"
                  role="radio"
                  aria-checked={!activeOutfit}
                  onClick={() => setSelectedOutfitId(null)}
                  className={`snap-start flex-shrink-0 w-[88px] text-center ${activeOutfit ? 'opacity-80 hover:opacity-100' : ''}`}
                >
                  <span
                    className={`flex h-[88px] w-[88px] items-center justify-center rounded-xl border-2 bg-surface-container-low transition-colors ${
                      activeOutfit ? 'border-transparent hover:border-secondary/50' : 'border-secondary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[30px] text-secondary">checkroom</span>
                  </span>
                  <span className="mt-1 block font-label-sm text-label-sm text-primary">My outfit</span>
                </button>
                {visibleOutfits.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={activeOutfit?.id === o.id}
                    aria-label={o.label}
                    onClick={() => setSelectedOutfitId(o.id)}
                    className={`snap-start flex-shrink-0 w-[88px] text-center ${activeOutfit && activeOutfit.id !== o.id ? 'opacity-80 hover:opacity-100' : ''}`}
                  >
                    <span
                      className={`relative block h-[88px] w-[88px] overflow-hidden rounded-xl border-2 transition-colors ${
                        activeOutfit?.id === o.id ? 'border-secondary' : 'border-transparent hover:border-secondary/50'
                      }`}
                    >
                      <img src={o.imageUrl} alt={o.alt} className="h-full w-full object-cover" />
                      {activeOutfit?.id === o.id && (
                        <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-secondary text-surface">
                          <span className="material-symbols-outlined text-[14px]">check</span>
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block font-label-sm text-label-sm text-primary">{o.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!resultImage && !isProcessing && (
            <div className={hasModels ? 'space-y-3' : 'hidden'}>
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-outline-variant/40" />
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Or try on a model</span>
                <span className="h-px flex-1 bg-outline-variant/40" />
              </div>
              <p className="font-body-sm text-body-sm text-outline text-center">{tryOnZone.subtitle}</p>
              <div className={`grid gap-3 ${visibleModelCount === 2 ? 'grid-cols-2 max-w-[240px] mx-auto' : 'grid-cols-3'}`}>
                {tryOnZone.models.map((model) => (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => handleModelSelect(model)}
                    disabled={isLoadingModel}
                    aria-pressed={selectedModelId === model.id}
                    aria-label={model.label}
                    className={`aspect-square rounded-xl overflow-hidden border-2 bg-surface-container-low transition-colors disabled:cursor-wait ${
                      selectedModelId === model.id ? 'border-secondary' : 'border-transparent hover:border-secondary/50'
                    } ${availableModelIds.includes(model.id) ? '' : 'hidden'}`}
                  >
                    <img
                      src={model.imageUrl}
                      alt={model.alt}
                      onLoad={() => setAvailableModelIds((ids) => (ids.includes(model.id) ? ids : [...ids, model.id]))}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {tryOnZone.adjustLabel && !activeOutfit && !selectedModelId && !resultImage && !isProcessing && !isCameraOpen && (
            <label className="flex items-start gap-3 rounded-xl border border-outline-variant/40 bg-surface-container-low p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={adjustOutfit}
                onChange={(e) => setAdjustOutfit(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#B99A62] flex-shrink-0"
              />
              <span className="font-body-sm text-body-sm text-primary">
                {tryOnZone.adjustLabel}
                <span className="block text-outline">Only that part changes. Everything else stays as in your photo.</span>
              </span>
            </label>
          )}

          <div className="flex items-center gap-2 text-outline">
            <span className="material-symbols-outlined text-[16px]">privacy_tip</span>
            <p className="font-body-sm text-body-sm">Your photo is used only for this preview and isn&apos;t stored.</p>
          </div>

          {resultError && (
            <div className="flex items-start gap-2 bg-error-container/40 border border-error/30 rounded-xl p-3">
              <span className="material-symbols-outlined text-error text-[18px] flex-shrink-0">error</span>
              <div className="space-y-1">
                <p className="font-body-sm text-body-sm text-primary">{resultError}</p>
                {resultHint && hasModels && (
                  <p className="font-body-sm text-body-sm text-on-surface-variant">Or pick one of our models above to see the piece right away.</p>
                )}
              </div>
            </div>
          )}

          {resultImage && (
            <div className="flex items-start gap-2 bg-secondary-container/20 border border-secondary/30 rounded-xl p-3">
              <span className="material-symbols-outlined text-secondary text-[18px] flex-shrink-0">check_circle</span>
              <p className="font-body-sm text-body-sm text-primary">
                Here&apos;s how {productTitle} looks on {selectedModelId ? 'our model' : 'you'}!
                {resultOutfitId && (
                  <span className="block text-on-surface-variant">Styled with the {zoneOutfits.find((o) => o.id === resultOutfitId)?.label ?? 'chosen'} outfit.</span>
                )}
                {resultAdjusted && (
                  <span className="block text-on-surface-variant">If your outfit covered the area, we adjusted it for a clear view of the jewellery.</span>
                )}
              </p>
            </div>
          )}

          {resultImage ? (
            <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleDownload}
                className="flex-1 bg-primary text-surface py-3.5 rounded-full font-label-lg text-label-lg uppercase tracking-wider hover:bg-tertiary transition-colors flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                Save Photo
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 border border-secondary text-secondary hover:bg-secondary-container/20 py-3.5 rounded-full font-label-lg text-label-lg uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
                Try Another Photo
              </button>
            </div>
            {isOwnPhoto && visibleOutfits.length > 0 && (
              <button
                type="button"
                onClick={handleChangeLook}
                className="w-full flex items-center justify-center gap-2 py-2 font-label-md text-label-md uppercase tracking-wider text-secondary hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">checkroom</span>
                Try a different look
              </button>
            )}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleContinue}
              disabled={!selfieFile || isProcessing}
              className="w-full bg-primary text-surface py-3.5 rounded-full font-label-lg text-label-lg uppercase tracking-wider hover:bg-tertiary transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <>
                  <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                  Generating...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                  Continue
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
