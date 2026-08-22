import React, { useEffect, useRef, useState } from 'react';

export default function AnimatedBackground() {
  const canvasRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: -1000, y: -1000 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // Particle Stars
    const particleCount = Math.min(Math.floor((width * height) / 12000), 75);
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 1.6 + 0.4,
      alpha: Math.random() * 0.7 + 0.2,
      speedY: -(Math.random() * 0.25 + 0.05),
      speedX: (Math.random() - 0.5) * 0.15,
      twinkleSpeed: Math.random() * 0.02 + 0.005,
      color: Math.random() > 0.6 ? '#6366f1' : Math.random() > 0.5 ? '#06b6d4' : '#ffffff'
    }));

    // Flight Route Arcs
    const routes = [
      { start: { x: 0.1, y: 0.8 }, cp: { x: 0.35, y: 0.25 }, end: { x: 0.85, y: 0.35 }, progress: 0.1, speed: 0.0008, color: 'rgba(99, 102, 241, 0.35)' },
      { start: { x: 0.8, y: 0.9 }, cp: { x: 0.6, y: 0.4 }, end: { x: 0.15, y: 0.2 }, progress: 0.6, speed: 0.0006, color: 'rgba(6, 182, 212, 0.3)' },
      { start: { x: 0.2, y: 0.15 }, cp: { x: 0.55, y: 0.75 }, end: { x: 0.95, y: 0.65 }, progress: 0.85, speed: 0.0005, color: 'rgba(168, 85, 247, 0.25)' }
    ];

    // Helper to calculate quadratic bezier point
    const getBezierPoint = (p0, p1, p2, t) => {
      const x = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
      const y = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;
      return { x, y };
    };

    // Draw miniature aircraft icon on curve
    const drawPlane = (x, y, angle, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color || '#38bdf8';
      ctx.shadowColor = color || '#38bdf8';
      ctx.shadowBlur = 8;
      
      // Simple jet silhouette
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(3, 4);
      ctx.lineTo(1, 3);
      ctx.lineTo(1, 7);
      ctx.lineTo(-1, 7);
      ctx.lineTo(-1, 3);
      ctx.lineTo(-3, 4);
      ctx.closePath();
      ctx.fill();

      // Pulsing beacon light
      ctx.beginPath();
      ctx.arc(0, -6, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.restore();
    };

    let tick = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      tick++;

      // 1. Draw glowing ambient Aurora mesh orbs
      const time = tick * 0.003;
      
      // Orb 1: Indigo Top Left
      const x1 = width * 0.25 + Math.sin(time * 0.8) * 80;
      const y1 = height * 0.25 + Math.cos(time * 0.6) * 60;
      const grad1 = ctx.createRadialGradient(x1, y1, 10, x1, y1, width * 0.45);
      grad1.addColorStop(0, 'rgba(99, 102, 241, 0.14)');
      grad1.addColorStop(0.5, 'rgba(79, 70, 229, 0.06)');
      grad1.addColorStop(1, 'rgba(10, 15, 29, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      // Orb 2: Cyan Bottom Right
      const x2 = width * 0.8 + Math.cos(time * 0.7) * 90;
      const y2 = height * 0.75 + Math.sin(time * 0.5) * 80;
      const grad2 = ctx.createRadialGradient(x2, y2, 10, x2, y2, width * 0.5);
      grad2.addColorStop(0, 'rgba(6, 182, 212, 0.12)');
      grad2.addColorStop(0.5, 'rgba(14, 116, 144, 0.05)');
      grad2.addColorStop(1, 'rgba(10, 15, 29, 0)');
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);

      // Orb 3: Purple Center Accent
      const x3 = width * 0.55 + Math.sin(time * 0.5) * 100;
      const y3 = height * 0.45 + Math.cos(time * 0.4) * 70;
      const grad3 = ctx.createRadialGradient(x3, y3, 10, x3, y3, width * 0.35);
      grad3.addColorStop(0, 'rgba(168, 85, 247, 0.08)');
      grad3.addColorStop(1, 'rgba(10, 15, 29, 0)');
      ctx.fillStyle = grad3;
      ctx.fillRect(0, 0, width, height);

      // 2. Draw flight route arcs
      routes.forEach(route => {
        const p0 = { x: route.start.x * width, y: route.start.y * height };
        const p1 = { x: route.cp.x * width, y: route.cp.y * height };
        const p2 = { x: route.end.x * width, y: route.end.y * height };

        // Draw dotted dashed route arc
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
        ctx.strokeStyle = route.color;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.restore();

        // City endpoints rings
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = route.color;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p2.x, p2.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = route.color;
        ctx.fill();

        // Advance plane progress
        route.progress += route.speed;
        if (route.progress > 1) route.progress = 0;

        const curPoint = getBezierPoint(p0, p1, p2, route.progress);
        const nextPoint = getBezierPoint(p0, p1, p2, Math.min(route.progress + 0.01, 1));
        const angle = Math.atan2(nextPoint.y - curPoint.y, nextPoint.x - curPoint.x) + Math.PI / 2;

        drawPlane(curPoint.x, curPoint.y, angle, route.color.replace('0.3', '0.9').replace('0.25', '0.9'));
      });

      // 3. Draw twinkling particles / stars
      particles.forEach(p => {
        p.y += p.speedY;
        p.x += p.speedX;
        p.alpha += Math.sin(tick * p.twinkleSpeed) * 0.01;

        if (p.y < 0) {
          p.y = height;
          p.x = Math.random() * width;
        }
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;

        const currentAlpha = Math.max(0.1, Math.min(0.85, p.alpha));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = currentAlpha;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.radius > 1.2 ? 6 : 0;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="animated-background-wrapper" aria-hidden="true">
      <canvas ref={canvasRef} className="animated-background-canvas" />
      <div 
        className="mouse-ambient-glow" 
        style={{ 
          transform: `translate(${mousePos.x}px, ${mousePos.y}px)` 
        }} 
      />
      <div className="ambient-grid-overlay" />
    </div>
  );
}
