import React, { useRef, useEffect, useState } from 'react';
import { BarChart3, FileText, Lightbulb, Scale } from 'lucide-react';

export default function HeroMotionStage() {
  const canvasRef = useRef(null);
  const [orbitAngle, setOrbitAngle] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const animFrameRef = useRef(null);
  const lastTimeRef = useRef(null);

  // 1. Smooth 60fps/120fps Animation Loop for 3D Orbiting Cards
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let currentAngle = 0;

    const animate = (time) => {
      if (!lastTimeRef.current) lastTimeRef.current = time;
      const delta = (time - lastTimeRef.current) / 1000;
      lastTimeRef.current = time;

      // Speed: 0.25 rad/sec (~25s full 360-degree orbital revolution), slows on hover
      const speed = isHovered ? 0.07 : 0.25;
      currentAngle = (currentAngle + speed * delta) % (Math.PI * 2);
      setOrbitAngle(currentAngle);

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isHovered]);

  // 2. High-Fidelity 3D Rotating Globe Canvas Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let globeAngle = 0;
    let globeFrameId = null;
    let lastGlobeTime = performance.now();

    // Continent coordinate chains for realistic spinning landmasses (lat, lon in radians)
    const continentChains = [
      // North America
      [
        { lat: 1.1, lon: -2.3 }, { lat: 1.0, lon: -1.7 }, { lat: 0.8, lon: -1.4 },
        { lat: 0.6, lon: -1.3 }, { lat: 0.5, lon: -1.6 }, { lat: 0.7, lon: -2.1 },
        { lat: 0.9, lon: -2.4 }, { lat: 1.1, lon: -2.3 }
      ],
      // South America
      [
        { lat: 0.2, lon: -1.3 }, { lat: -0.1, lon: -0.9 }, { lat: -0.4, lon: -0.8 },
        { lat: -0.8, lon: -1.1 }, { lat: -0.9, lon: -1.2 }, { lat: -0.5, lon: -1.3 },
        { lat: 0.0, lon: -1.4 }, { lat: 0.2, lon: -1.3 }
      ],
      // Europe & North Africa
      [
        { lat: 1.0, lon: 0.1 }, { lat: 1.1, lon: 0.6 }, { lat: 0.9, lon: 0.7 },
        { lat: 0.7, lon: 0.5 }, { lat: 0.6, lon: 0.1 }, { lat: 0.8, lon: -0.1 },
        { lat: 1.0, lon: 0.1 }
      ],
      // Africa
      [
        { lat: 0.6, lon: 0.1 }, { lat: 0.5, lon: 0.7 }, { lat: 0.1, lon: 0.8 },
        { lat: -0.4, lon: 0.7 }, { lat: -0.6, lon: 0.4 }, { lat: -0.4, lon: 0.2 },
        { lat: 0.1, lon: 0.0 }, { lat: 0.6, lon: 0.1 }
      ],
      // Asia & India
      [
        { lat: 1.1, lon: 1.1 }, { lat: 1.2, lon: 2.1 }, { lat: 0.9, lon: 2.4 },
        { lat: 0.6, lon: 2.2 }, { lat: 0.4, lon: 1.7 }, { lat: 0.2, lon: 1.4 },
        { lat: 0.4, lon: 1.3 }, { lat: 0.7, lon: 1.1 }, { lat: 1.1, lon: 1.1 }
      ],
      // Australia / Pacific
      [
        { lat: -0.3, lon: 2.1 }, { lat: -0.35, lon: 2.6 }, { lat: -0.6, lon: 2.6 },
        { lat: -0.65, lon: 2.2 }, { lat: -0.3, lon: 2.1 }
      ]
    ];

    const renderGlobe = (now) => {
      const dt = (now - lastGlobeTime) / 1000;
      lastGlobeTime = now;

      // Smooth axial spin: complete planetary rotation in ~22 seconds
      globeAngle = (globeAngle + 0.28 * dt) % (Math.PI * 2);

      const width = canvas.width;
      const height = canvas.height;
      const cx = width / 2;
      const cy = height / 2;
      const radius = 72;

      ctx.clearRect(0, 0, width, height);

      // --- 1. Atmospheric Outer Glow Corona ---
      const outerAura = ctx.createRadialGradient(cx, cy, radius * 0.8, cx, cy, radius * 1.38);
      outerAura.addColorStop(0, 'rgba(123, 97, 255, 0.45)');
      outerAura.addColorStop(0.5, 'rgba(99, 102, 241, 0.22)');
      outerAura.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = outerAura;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.38, 0, Math.PI * 2);
      ctx.fill();

      // --- 2. 3D Spherical Clipping Mask ---
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Translucent illuminated purple-indigo sphere core
      const sphereBg = ctx.createRadialGradient(
        cx - radius * 0.35,
        cy - radius * 0.35,
        radius * 0.05,
        cx,
        cy,
        radius
      );
      sphereBg.addColorStop(0, '#B49BFF');
      sphereBg.addColorStop(0.3, '#7C67FE');
      sphereBg.addColorStop(0.65, '#4F46E5');
      sphereBg.addColorStop(0.9, '#312E81');
      sphereBg.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = sphereBg;
      ctx.fillRect(0, 0, width, height);

      // --- 3. Rotating Meridians (Longitude Lines) ---
      const numMeridians = 12;
      for (let i = 0; i < numMeridians; i++) {
        const lon = (i * Math.PI) / (numMeridians / 2) + globeAngle;
        const cosLon = Math.cos(lon);
        const sinLon = Math.sin(lon);

        const rx = Math.abs(cosLon) * radius;
        if (rx > 0.6) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, radius, 0, 0, Math.PI * 2);
          if (sinLon > 0) {
            ctx.strokeStyle = 'rgba(235, 242, 255, 0.38)';
            ctx.lineWidth = 1;
          } else {
            ctx.strokeStyle = 'rgba(165, 180, 252, 0.12)';
            ctx.lineWidth = 0.7;
          }
          ctx.stroke();
        }
      }

      // --- 4. Latitude Parallels (Equator & Rings) ---
      const latitudes = [-0.85, -0.5, -0.2, 0, 0.2, 0.5, 0.85];
      latitudes.forEach((latVal) => {
        const yOffset = latVal * radius * 0.88;
        const rLat = Math.sqrt(Math.max(0, radius * radius - yOffset * yOffset));
        ctx.beginPath();
        ctx.ellipse(cx, cy + yOffset, rLat, rLat * 0.28, 0, 0, Math.PI * 2);
        ctx.strokeStyle = latVal === 0 ? 'rgba(235, 242, 255, 0.32)' : 'rgba(210, 225, 255, 0.18)';
        ctx.lineWidth = latVal === 0 ? 1 : 0.75;
        ctx.stroke();
      });

      // --- 5. Rotating Continents & Digital Network Nodes ---
      continentChains.forEach((chain) => {
        ctx.beginPath();
        let isStarted = false;

        chain.forEach((pt) => {
          const effectiveLon = pt.lon + globeAngle;
          const cosLat = Math.cos(pt.lat);
          const sinLat = Math.sin(pt.lat);
          const x3d = radius * cosLat * Math.sin(effectiveLon);
          const y3d = -radius * sinLat;
          const z3d = radius * cosLat * Math.cos(effectiveLon);

          if (z3d > -8) {
            const px = cx + x3d;
            const py = cy + y3d;

            if (!isStarted) {
              ctx.moveTo(px, py);
              isStarted = true;
            } else {
              ctx.lineTo(px, py);
            }

            ctx.save();
            ctx.beginPath();
            ctx.arc(px, py, 1.8, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.shadowColor = '#93C5FD';
            ctx.shadowBlur = 4;
            ctx.fill();
            ctx.restore();
          }
        });

        if (isStarted) {
          ctx.strokeStyle = 'rgba(196, 181, 253, 0.45)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      });

      // --- 6. Specular Top-Left 3D Glass Light Bloom ---
      const specularGlow = ctx.createRadialGradient(
        cx - radius * 0.38,
        cy - radius * 0.38,
        0,
        cx - radius * 0.38,
        cy - radius * 0.38,
        radius * 0.88
      );
      specularGlow.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
      specularGlow.addColorStop(0.28, 'rgba(255, 255, 255, 0.25)');
      specularGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = specularGlow;
      ctx.fillRect(0, 0, width, height);

      // --- 7. Edge Rim Shadow & Ambient Vignette ---
      const rimLight = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius);
      rimLight.addColorStop(0, 'rgba(0, 0, 0, 0)');
      rimLight.addColorStop(0.85, 'rgba(123, 97, 255, 0.25)');
      rimLight.addColorStop(1, 'rgba(255, 255, 255, 0.5)');
      ctx.fillStyle = rimLight;
      ctx.fillRect(0, 0, width, height);

      ctx.restore();

      globeFrameId = requestAnimationFrame(renderGlobe);
    };

    globeFrameId = requestAnimationFrame(renderGlobe);

    return () => {
      if (globeFrameId) cancelAnimationFrame(globeFrameId);
    };
  }, []);

  // 3. The 4 Orbiting 3D Glass Cards (90 deg / π/2 offset)
  const cards = [
    {
      id: 'analytics',
      title: 'Evidence Analytics',
      icon: BarChart3,
      baseOffset: 0
    },
    {
      id: 'document',
      title: 'Audit Documentation',
      icon: FileText,
      baseOffset: Math.PI / 2
    },
    {
      id: 'insights',
      title: 'Strategic Insights',
      icon: Lightbulb,
      baseOffset: Math.PI
    },
    {
      id: 'decisions',
      title: 'Decision Balance',
      icon: Scale,
      baseOffset: (3 * Math.PI) / 2
    }
  ];

  // Orbital dimensions for 3D tilted ellipse
  const rx = 142; // Horizontal radius
  const ry = 50;  // Vertical depth radius
  const tiltRad = -0.22; // Elliptical tilt in radians (~ -13 degrees)

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="hero-motion-stage relative w-full max-w-4xl mx-auto rounded-3xl overflow-hidden shadow-lg border border-[#E2E6F5] dark:border-[#2A3454] select-none transition-all duration-300"
    >
      {/* Ambient Cosmic Lighting & Nebula Core */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Violet Nebula Core on Right Side */}
        <div className="absolute top-1/2 right-[24%] -translate-y-1/2 w-80 h-80 rounded-full bg-[#7B61FF]/18 dark:bg-[#7B61FF]/30 blur-3xl" />
        {/* Cyan Atmosphere Accent */}
        <div className="absolute top-[18%] right-[8%] w-60 h-60 rounded-full bg-[#38BDF8]/12 dark:bg-[#38BDF8]/18 blur-2xl" />
      </div>

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between p-6 sm:p-8 md:p-9 min-h-[310px] md:min-h-[330px]">
        {/* ========================================================= */}
        {/* LEFT COLUMN: HERO HEADLINE & ASSISTANT PROMPT              */}
        {/* ========================================================= */}
        <div className="w-full md:w-[46%] flex flex-col justify-center space-y-3.5 text-left mb-6 md:mb-0">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17213D] dark:text-white tracking-tight leading-tight">
              Hi, I'm{' '}
              <span className="bg-gradient-to-r from-[#7B61FF] via-[#9061FF] to-[#3B82F6] bg-clip-text text-transparent">
                VERA
              </span>
            </h1>
            <h2 className="text-xl sm:text-2xl font-bold text-[#17213D] dark:text-white tracking-tight">
              What are you trying to decide?
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#5E6882] dark:text-[#94A3B8] leading-relaxed max-w-sm">
            Tell me your decision in your own words. I'll help you research, compare options, understand risks, and see what could change your choice.
          </p>

          {/* Interactive Live Motion Status Pill */}
          <div className="pt-1 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#7B61FF]/10 dark:bg-[#7B61FF]/20 text-[#6D52F7] dark:text-[#A78BFA] border border-[#7B61FF]/20">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
              <span>3D Motion Universe</span>
            </span>
            <span className="text-[11px] text-[#7C849A] dark:text-[#64748B]">
              {isHovered ? 'Orbit paused on hover' : 'Continuous 3D rotation'}
            </span>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: 3D ROTATING GLOBE & ORBITING CARDS STAGE     */}
        {/* ========================================================= */}
        <div className="w-full md:w-[54%] h-[270px] sm:h-[290px] relative flex items-center justify-center">
          {/* 3D Tilted Orbital Rings (SVG Paths with Continuous Rotation & Glowing Beams) */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 400 290"
            fill="none"
          >
            <defs>
              <linearGradient id="orbitGlowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#7B61FF" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.75" />
              </linearGradient>
              <radialGradient id="ringCoreGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#7B61FF" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#7B61FF" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Ambient Background Aura */}
            <ellipse cx="200" cy="145" rx="170" ry="60" fill="url(#ringCoreGlow)" />

            {/* Inner Tilted Orbit Ring */}
            <g transform="translate(200, 145) rotate(-13)">
              <ellipse
                cx="0"
                cy="0"
                rx={rx}
                ry={ry}
                stroke="url(#orbitGlowGrad)"
                strokeWidth="1.6"
                strokeDasharray="6 4"
                className="opacity-80"
              />
              {/* Outer Secondary Orbit Ring */}
              <ellipse
                cx="0"
                cy="0"
                rx={rx * 1.18}
                ry={ry * 1.18}
                stroke="rgba(147, 197, 253, 0.35)"
                strokeWidth="1"
                strokeDasharray="4 8"
              />
            </g>

            {/* Stardust Sparkles traveling along orbit */}
            <circle
              cx={200 + Math.cos(orbitAngle + 0.8) * rx}
              cy={145 + Math.sin(orbitAngle + 0.8) * ry}
              r="2.5"
              fill="#FFFFFF"
              className="filter drop-shadow-[0_0_6px_#FFFFFF]"
            />
            <circle
              cx={200 + Math.cos(orbitAngle + 3.4) * rx}
              cy={145 + Math.sin(orbitAngle + 3.4) * ry}
              r="2"
              fill="#38BDF8"
              className="filter drop-shadow-[0_0_5px_#38BDF8]"
            />
            <circle
              cx={200 + Math.cos(orbitAngle + 5.1) * (rx * 1.18)}
              cy={145 + Math.sin(orbitAngle + 5.1) * (ry * 1.18)}
              r="1.8"
              fill="#A78BFA"
              className="filter drop-shadow-[0_0_4px_#A78BFA]"
            />
          </svg>

          {/* Central 3D Rotating Globe Canvas */}
          <div className="relative z-10 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={200}
              height={200}
              className="w-[180px] h-[180px] sm:w-[200px] sm:h-[200px] pointer-events-none filter drop-shadow-[0_0_28px_rgba(123,97,255,0.45)]"
            />
          </div>

          {/* 4 Orbiting 3D Glass Cards (Continuous Rotating Motion) */}
          {cards.map((card) => {
            const currentCardAngle = orbitAngle + card.baseOffset;

            // Untilted coordinates along ellipse
            const rawX = Math.cos(currentCardAngle) * rx;
            const rawY = Math.sin(currentCardAngle) * ry;

            // Apply ellipse tilt rotation (-13 deg)
            const rotatedX = rawX * Math.cos(tiltRad) - rawY * Math.sin(tiltRad);
            const rotatedY = rawX * Math.sin(tiltRad) + rawY * Math.cos(tiltRad);

            // 3D Depth calculation (depth factor based on sin of angle)
            const sinVal = Math.sin(currentCardAngle);
            const isFront = sinVal > -0.05;

            // Dynamic depth scaling and opacity
            const scale = isFront
              ? 0.98 + (sinVal + 1) * 0.08 // 0.98 -> 1.14
              : 0.82 + (sinVal + 1) * 0.08; // 0.74 -> 0.90
            const opacity = isFront
              ? 0.94 + sinVal * 0.06 // 0.94 -> 1.0
              : 0.65 + (sinVal + 1) * 0.15; // 0.65 -> 0.80
            const zIndex = isFront ? 25 : 5;

            const IconComponent = card.icon;

            return (
              <div
                key={card.id}
                style={{
                  transform: `translate3d(${rotatedX}px, ${rotatedY}px, 0) scale(${scale})`,
                  opacity,
                  zIndex,
                  willChange: 'transform, opacity'
                }}
                className="absolute flex items-center justify-center pointer-events-auto transition-shadow duration-300"
              >
                {/* Frosted Glass Card with Ethereal Glow */}
                <div
                  title={card.title}
                  className={`group/card relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center p-2.5 transition-all duration-300 cursor-pointer ${
                    isFront
                      ? 'hero-glass-card-front backdrop-blur-md hover:scale-110'
                      : 'hero-glass-card-back shadow-sm backdrop-blur-sm'
                  }`}
                >
                  {/* Icon */}
                  <IconComponent
                    className={`w-6 h-6 sm:w-7 sm:h-7 transition-colors duration-200 ${
                      isFront
                        ? 'text-[#6D52F7] dark:text-[#C4B5FD] group-hover/card:text-[#4F46E5] dark:group-hover/card:text-white filter drop-shadow-[0_2px_8px_rgba(109,82,247,0.3)]'
                        : 'text-[#818CF8]/80 dark:text-[#A5B4FC]/70'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
