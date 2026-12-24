import React, { useEffect, useRef, useState } from 'react';
import { uiSounds } from '../../services/soundService';

const RING = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-white';
const ROUND = `w-12 h-12 rounded-full flex items-center justify-center text-white backdrop-blur-md ${RING}`;

export const CameraScreen: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [starting, setStarting] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [error, setError] = useState('');

  const release = () => {
    requestRef.current += 1;
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    const onVisibility = () => {
      if (!document.hidden) return;
      release();
      setStream(null);
      setStarting(false);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (document.pictureInPictureElement === videoRef.current && videoRef.current) document.exitPictureInPicture().catch(() => undefined);
      release();
    };
  }, []);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  const start = async () => {
    uiSounds.click();
    release();
    const request = requestRef.current;
    setError('');
    setStarting(true);
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: true });
      if (request !== requestRef.current) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current = media;
      setVideoOff(false);
      setStream(media);
    } catch (err) {
      if (request !== requestRef.current) return;
      const name = err instanceof DOMException ? err.name : '';
      setError(
        name === 'NotAllowedError' ? 'Permissão negada. Libere o acesso à câmera no navegador.'
          : name === 'NotFoundError' ? 'Nenhuma câmera encontrada.'
            : 'Não foi possível abrir a câmera.'
      );
      uiSounds.error();
    }
    setStarting(false);
  };

  const toggle = () => {
    uiSounds.click();
    if (videoOff) {
      setVideoOff(false);
      start();
    } else {
      release();
      setStream(null);
      setVideoOff(true);
    }
  };

  const togglePiP = async () => {
    uiSounds.click();
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await videoRef.current?.requestPictureInPicture();
    } catch {
      uiSounds.error();
    }
  };

  if (!stream && !videoOff) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-4 px-8 text-center bg-black">
        <span className="material-symbols-outlined !text-[40px] text-white/70" aria-hidden="true">{error ? 'videocam_off' : 'videocam'}</span>
        <p className="text-sm text-white/80" role={error ? 'alert' : undefined}>{error || 'A imagem aparece só para você. Nada é gravado nem enviado.'}</p>
        <button onClick={start} disabled={starting} className={`h-9 px-5 rounded-full bg-white text-black text-xs font-bold ${RING} focus-visible:ring-offset-2 focus-visible:ring-offset-black`}>
          {starting ? 'Abrindo...' : 'Ligar câmera'}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative bg-black overflow-hidden rounded-[32px]">
      {stream ? (
        <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover -scale-x-100" />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[#1a1a1a] text-white/70 text-sm">Câmera desligada</div>
      )}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 z-20">
        <button onClick={toggle} aria-label={videoOff ? 'Ligar câmera' : 'Desligar câmera'} className={`${ROUND} ${videoOff ? 'bg-red-600' : 'bg-black/60 hover:bg-black/80'}`}>
          <span className="material-symbols-outlined !text-[20px]" aria-hidden="true">{videoOff ? 'videocam_off' : 'videocam'}</span>
        </button>
        {stream && (
          <button onClick={togglePiP} aria-label="Janela flutuante" className={`${ROUND} bg-black/60 hover:bg-black/80`}>
            <span className="material-symbols-outlined !text-[20px]" aria-hidden="true">picture_in_picture_alt</span>
          </button>
        )}
      </div>
    </div>
  );
};
