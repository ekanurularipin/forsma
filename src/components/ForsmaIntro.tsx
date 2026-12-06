'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import Image from 'next/image';

interface ForsmaIntroProps {
  isEmailConfirmed?: boolean;
}

export default function ForsmaIntro({ isEmailConfirmed = false }: ForsmaIntroProps) {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);
  const [phase, setPhase] = useState<'shout' | 'audio'>('shout');
  const startedRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const closeOverlay = useCallback(() => {
    setClosing(true);
    setTimeout(() => setVisible(false), 650);
  }, []);

  const startMainAudio = useCallback(() => {
    setPhase('audio');
    try {
      const audio = new Audio('/solid.mp3');
      audio.volume = 1.0;
      audioRef.current = audio;

      audio.onended = () => {
        closeOverlay();
      };

      audio.play().catch(() => {
        setTimeout(() => closeOverlay(), 3000);
      });
    } catch {
      setTimeout(() => closeOverlay(), 3000);
    }
  }, [closeOverlay]);

  const runIntroSequence = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const shout = new SpeechSynthesisUtterance('forsma!');
      shout.lang = 'id-ID';
      shout.rate = 0.68; // Tempo diperlambat agar bacaan "FORSMA!" terdengar mantap & jelas
      shout.pitch = 1.12;
      shout.volume = 2.0;

      let audioTriggered = false;
      const triggerNext = () => {
        if (!audioTriggered) {
          audioTriggered = true;
          setTimeout(() => {
            startMainAudio();
          }, 350); // Jeda napas 0,35 detik sebelum audio /solid.mp3 masuk
        }
      };

      shout.onend = triggerNext;
      shout.onerror = triggerNext;

      window.speechSynthesis.speak(shout);

      // Pengaman jika browser tidak memicu event onend dalam 2,6 detik
      setTimeout(triggerNext, 1000);
    } else {
      setTimeout(() => startMainAudio(), 2000);
    }
  }, [startMainAudio]);

  const handleInteraction = useCallback(() => {
    if (!startedRef.current) {
      runIntroSequence();
    } else {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      closeOverlay();
    }
  }, [runIntroSequence, closeOverlay]);

  useEffect(() => {
    runIntroSequence();

    // Pengaman total maksimal 14 detik (2,6 detik "FORSMA!" + 10 detik audio + jeda)
    const maxTimer = setTimeout(() => {
      closeOverlay();
    }, 14000);

    return () => {
      clearTimeout(maxTimer);
    };
  }, [runIntroSequence, closeOverlay]);

  if (!visible) return null;

  return (
    <div
      onClick={handleInteraction}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#141414] text-white transition-opacity duration-500 cursor-pointer select-none ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex items-center justify-center">
        <div className="absolute -inset-6 rounded-full bg-linear-to-tr from-[#E11D2A] via-[#009FE3] to-[#E11D2A] opacity-45 blur-2xl animate-pulse" />
        <div
          className={`relative h-40 w-40 md:h-48 md:w-48 rounded-full bg-white p-2 shadow-2xl ring-4 transition-all duration-500 ${
            phase === 'shout'
              ? 'ring-[#E11D2A] scale-110'
              : 'ring-[#009FE3] scale-100 animate-[bounce_1.5s_ease-in-out_infinite]'
          }`}
        >
          <Image
            src="/logo-forsma.png"
            alt="Logo FORSMA Mangkubumi"
            width={192}
            height={192}
            className="h-full w-full object-contain rounded-full"
            priority
          />
        </div>
      </div>

      <div className="mt-8 text-center px-6">
        {phase === 'shout' ? (
          <div className="animate-pulse">
            <h1 className="text-5xl md:text-7xl font-black tracking-widest uppercase">
              <span className="text-[#E11D2A]">FOR</span>
              <span className="text-[#009FE3]">SMA!</span>
            </h1>
            <p className="mt-2 text-xs md:text-sm uppercase tracking-[0.25em] text-gray-300">
              Kecamatan Mangkubumi • Kota Tasikmalaya
            </p>
          </div>
        ) : (
          <div>
            {isEmailConfirmed && (
              <span className="inline-block rounded-full bg-[#009FE3]/20 border border-[#009FE3] px-4 py-1 text-xs font-bold uppercase tracking-widest text-[#009FE3] mb-3">
                Verifikasi Email Berhasil
              </span>
            )}
            <h2 className="text-2xl md:text-4xl font-extrabold tracking-wide">
              <span className="text-[#E11D2A]">FOR</span>
              <span className="text-[#009FE3]">SMA</span> MANGKUBUMI —{' '}
              <span className="text-[#E11D2A]">SOLID!</span>
            </h2>
            <p className="mt-2 text-xs md:text-sm uppercase tracking-[0.2em] text-gray-300">
              {isEmailConfirmed
                ? 'Akun Operator Aktif • Selamat Bergabung'
                : 'Forum Operator Dapodik Sekolah Dasar • Kota Tasikmalaya'}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleInteraction();
          }}
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-linear-to-r from-[#E11D2A] to-[#009FE3] px-6 py-2.5 text-sm font-bold text-white shadow-lg hover:scale-105 transition-transform"
        >
          <span>📣</span> {phase === 'shout' ? 'FORSMA! SOLID!' : 'Masuk ke Halaman Utama'}
        </button>
      </div>
    </div>
  );
}
