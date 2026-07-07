/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';

interface ConfettiProps {
  trigger: boolean;
  onComplete?: () => void;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  color: string;
  shape: 'circle' | 'square' | 'triangle';
  speedX: number;
  speedY: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
}

const SHAPES: ('circle' | 'square' | 'triangle')[] = ['circle', 'square', 'triangle'];
// World Cup FIFA-themed color palette: Gold, Blue, Green, White, Red
const WORLD_CUP_COLORS = [
  '#FFD700', // Gold
  '#0056B3', // Royal Blue
  '#22C55E', // Green
  '#EF4444', // Red
  '#FFFFFF', // White
  '#F59E0B', // Amber Gold
  '#06B6D4'  // Cyan
];

export const Confetti: React.FC<ConfettiProps> = ({ trigger, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  const initParticles = (width: number, height: number) => {
    const count = 150;
    const particles: Particle[] = [];

    // Left explosion
    for (let i = 0; i < count / 2; i++) {
      particles.push({
        x: 0,
        y: height - 50,
        size: Math.random() * 8 + 6,
        color: WORLD_CUP_COLORS[Math.floor(Math.random() * WORLD_CUP_COLORS.length)],
        shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
        speedX: Math.random() * 15 + 5, // shoot right
        speedY: -(Math.random() * 20 + 10), // shoot up
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() * 6 - 3) * 3,
        opacity: 1
      });
    }

    // Right explosion
    for (let i = 0; i < count / 2; i++) {
      particles.push({
        x: width,
        y: height - 50,
        size: Math.random() * 8 + 6,
        color: WORLD_CUP_COLORS[Math.floor(Math.random() * WORLD_CUP_COLORS.length)],
        shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
        speedX: -(Math.random() * 15 + 5), // shoot left
        speedY: -(Math.random() * 20 + 10), // shoot up
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() * 6 - 3) * 3,
        opacity: 1
      });
    }

    particlesRef.current = particles;
  };

  useEffect(() => {
    if (!trigger) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    initParticles(canvas.width, canvas.height);

    const updateAndDraw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const particles = particlesRef.current;
      let activeCount = 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.opacity <= 0) continue;

        activeCount++;

        // Apply physics
        p.x += p.speedX;
        p.y += p.speedY;
        p.speedY += 0.45; // gravity
        p.speedX *= 0.98; // air resistance
        p.rotation += p.rotationSpeed;

        // Fade out as they get low
        if (p.y > canvas.height * 0.7) {
          p.opacity -= 0.015;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;

        ctx.beginPath();
        if (p.shape === 'circle') {
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'triangle') {
          ctx.moveTo(0, -p.size / 2);
          ctx.lineTo(p.size / 2, p.size / 2);
          ctx.lineTo(-p.size / 2, p.size / 2);
          ctx.closePath();
          ctx.fill();
        } else {
          // Square
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        }
        ctx.restore();
      }

      if (activeCount > 0) {
        animationFrameRef.current = requestAnimationFrame(updateAndDraw);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (onComplete) {
          onComplete();
        }
      }
    };

    updateAndDraw();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [trigger, onComplete]);

  if (!trigger) return null;

  return (
    <canvas
      ref={canvasRef}
      id="confetti-canvas"
      className="fixed inset-0 w-full h-full pointer-events-none z-50"
    />
  );
};
