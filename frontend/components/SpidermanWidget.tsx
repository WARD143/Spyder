'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';

interface SpidermanWidgetProps {
  targetId?: string;
}

export default function SpidermanWidget({ targetId = 'nav-register-btn' }: SpidermanWidgetProps) {
  const [mounted, setMounted] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [coords, setCoords] = useState<{ left: number; top: number } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const idleTweenRef = useRef<gsap.core.Tween | null>(null);
  const isHoveredRef = useRef(false);
  const isClickingRef = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Mount check for SSR / Portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Pre-verify image loading
  useEffect(() => {
    const img = new Image();
    img.src = '/spiderman.png';
    img.onload = () => {
      setImageLoaded(true);
    };
    img.onerror = (err) => {
      console.error('Failed to load image at /spiderman.png:', err);
      setImageError(true);
    };
  }, []);

  // Track target element position using getBoundingClientRect()
  useEffect(() => {
    if (!mounted) return;

    const updatePosition = () => {
      const btn = document.getElementById(targetId);
      if (btn) {
        const rect = btn.getBoundingClientRect();
        setCoords({
          left: rect.left + rect.width / 2,
          top: rect.bottom,
        });
      }
    };

    updatePosition();

    window.addEventListener('resize', updatePosition, { passive: true });
    window.addEventListener('scroll', updatePosition, { passive: true });

    // Ensure alignment across renders
    const rafId = requestAnimationFrame(updatePosition);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
      cancelAnimationFrame(rafId);
    };
  }, [mounted, targetId]);

  // Setup GSAP animation
  useEffect(() => {
    if (!mounted || !imageLoaded || imageError || !containerRef.current || !coords) return;

    const elem = containerRef.current;

    gsap.set(elem, {
      rotation: -7,
      transformOrigin: '50% 0px',
    });

    const tween = gsap.to(elem, {
      rotation: 7,
      duration: 2.5,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    });

    idleTweenRef.current = tween;

    const handleScroll = () => {
      if (isHoveredRef.current || isClickingRef.current) return;

      if (idleTweenRef.current) {
        gsap.to(idleTweenRef.current, { timeScale: 2.2, duration: 0.2 });
      }

      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }

      scrollTimeoutRef.current = setTimeout(() => {
        if (idleTweenRef.current) {
          gsap.to(idleTweenRef.current, { timeScale: 1.0, duration: 0.5 });
        }
      }, 150);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      tween.kill();
      window.removeEventListener('scroll', handleScroll);
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, [mounted, imageLoaded, imageError, coords]);

  if (!mounted || !imageLoaded || imageError || !coords) {
    return null;
  }

  // Hover handlers
  const handleMouseEnter = () => {
    isHoveredRef.current = true;
    if (idleTweenRef.current && !isClickingRef.current) {
      idleTweenRef.current.pause();
    }
    if (imageRef.current) {
      gsap.to(imageRef.current, {
        scale: 1.08,
        filter: 'brightness(1.10)',
        duration: 0.25,
        ease: 'power2.out',
      });
    }
  };

  const handleMouseLeave = () => {
    isHoveredRef.current = false;
    if (imageRef.current) {
      gsap.to(imageRef.current, {
        scale: 1.0,
        filter: 'brightness(1.0)',
        duration: 0.25,
        ease: 'power2.out',
      });
    }
    if (idleTweenRef.current && !isClickingRef.current) {
      idleTweenRef.current.resume();
    }
  };

  // Click handler
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!containerRef.current || isClickingRef.current) return;
    isClickingRef.current = true;

    if (idleTweenRef.current) {
      idleTweenRef.current.pause();
    }

    const tl = gsap.timeline({
      onComplete: () => {
        isClickingRef.current = false;
        if (isHoveredRef.current) {
          // Pause while hovered
        } else if (idleTweenRef.current) {
          gsap.to(containerRef.current, {
            rotation: 7,
            duration: 0.4,
            ease: 'sine.inOut',
            onComplete: () => {
              idleTweenRef.current?.resume();
            },
          });
        }
      },
    });

    tl.to(containerRef.current, {
      rotation: 20,
      duration: 0.35,
      ease: 'power2.out',
    })
      .to(containerRef.current, {
        rotation: -20,
        duration: 0.5,
        ease: 'power2.inOut',
      })
      .to(containerRef.current, {
        rotation: 0,
        duration: 0.35,
        ease: 'power2.inOut',
      });
  };

  const portalContent = (
    <div
      ref={containerRef}
      className="fixed pointer-events-none flex flex-col items-center overflow-visible w-[120px] sm:w-[180px] md:w-[220px] h-[260px]"
      style={{
        left: `${coords.left}px`,
        top: `${coords.top}px`,
        transform: 'translateX(-50%)',
        transformOrigin: '50% 0px',
        zIndex: 99999,
      }}
    >
      {/* 40px Web thread extending from bottom-center of Register button */}
      <div className="flex flex-col items-center overflow-visible">
        <div className="w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(34,211,238,0.8)] -mb-0.5 z-10" />
        <svg
          width="2"
          height="40"
          viewBox="0 0 2 40"
          className="overflow-visible drop-shadow-[0_0_3px_rgba(255,255,255,0.7)]"
        >
          <line
            x1="1"
            y1="0"
            x2="1"
            y2="40"
            stroke="rgba(240, 240, 255, 0.85)"
            strokeWidth="1.5"
            strokeDasharray="3 1"
          />
        </svg>
      </div>

      {/* Spider-Man Image */}
      <div
        className="pointer-events-auto cursor-pointer select-none -mt-0.5 overflow-visible w-full flex justify-center"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imageRef}
          src="/spiderman.png"
          alt="Hanging Character"
          className="w-[120px] sm:w-[180px] md:w-[220px] h-auto object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.75)] transition-all overflow-visible block"
          draggable={false}
          style={{
            maxWidth: 'none',
            objectFit: 'contain',
          }}
        />
      </div>
    </div>
  );

  return createPortal(portalContent, document.body);
}
