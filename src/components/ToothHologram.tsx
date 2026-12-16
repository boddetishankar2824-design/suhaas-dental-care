"use client";

import Image from "next/image";
import React from "react";

export function ToothHologram() {
  return (
    <div
      className="relative mx-auto flex items-center justify-center select-none"
      data-tooth-stage
    >
      {/* Ambient cyan-white studio backlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[44%] h-[300px] w-[300px] sm:h-[400px] sm:w-[400px] lg:h-[490px] lg:w-[490px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(205,244,255,0.68)_0%,rgba(130,214,255,0.28)_42%,transparent_72%)] blur-2xl"
      />

      {/* Floating 3D Molar Tooth + Proportional Holo Cube + Conformal CAD Wireframe + Scanning Plane */}
      <div
        data-tooth-float
        className="relative z-10 h-[clamp(300px,49svh,530px)] sm:h-[clamp(330px,52svh,540px)] lg:h-[clamp(370px,56svh,555px)] w-auto aspect-[465/710]"
      >
        {/* 3D Perspective Holographic Bounding Box scaled proportionally to the tooth */}
        <div
          aria-hidden="true"
          data-holo-cube
          className="pointer-events-none absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[140%] aspect-square z-20"
        >
          <svg
            viewBox="0 0 520 520"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full overflow-visible"
          >
            <defs>
              <filter id="cyanGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <linearGradient id="beamFadeDown" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#baf4ff" stopOpacity="0.85" />
                <stop offset="65%" stopColor="#72e0ff" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#72e0ff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="edgeSoft" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#b5f2ff" stopOpacity="0.55" />
                <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#94ebff" stopOpacity="0.55" />
              </linearGradient>
              <radialGradient id="nodeRadial">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="30%" stopColor="#b0f3ff" stopOpacity="0.85" />
                <stop offset="68%" stopColor="#4ed9ff" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#4ed9ff" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Back edges of 3D cube */}
            <g stroke="#a6edff" strokeOpacity="0.52" strokeWidth="1.15">
              <line x1="274" y1="42" x2="88" y2="88" />
              <line x1="274" y1="42" x2="438" y2="96" />
              <line x1="274" y1="42" x2="274" y2="232" strokeOpacity="0.18" strokeDasharray="4 4" />
            </g>

            {/* Top-front diamond plane & front vertical/diagonal frame */}
            <g filter="url(#cyanGlow)">
              <line x1="88" y1="88" x2="314" y2="136" stroke="url(#edgeSoft)" strokeWidth="1.5" />
              <line x1="438" y1="96" x2="314" y2="136" stroke="url(#edgeSoft)" strokeWidth="1.5" />
              <line x1="88" y1="264" x2="314" y2="326" stroke="url(#edgeSoft)" strokeWidth="1.65" />
              <line x1="438" y1="272" x2="314" y2="326" stroke="url(#edgeSoft)" strokeWidth="1.65" />
              <line x1="88" y1="88" x2="88" y2="404" stroke="url(#beamFadeDown)" strokeWidth="1.35" />
              <line x1="438" y1="96" x2="438" y2="412" stroke="url(#beamFadeDown)" strokeWidth="1.35" />
              <line x1="314" y1="136" x2="314" y2="446" stroke="url(#beamFadeDown)" strokeWidth="1.65" />
            </g>

            {/* Subtle inner cross-hair calibration ticks on front pillar */}
            <g stroke="#c8f7ff" strokeOpacity="0.55" strokeWidth="1">
              <line x1="309" y1="186" x2="319" y2="186" />
              <line x1="311" y1="216" x2="317" y2="216" />
              <line x1="309" y1="246" x2="319" y2="246" />
              <line x1="311" y1="276" x2="317" y2="276" />
            </g>

            {/* Glowing star-flare corner nodes */}
            {[
              { x: 274, y: 42, r: 9, op: 0.72 },
              { x: 88, y: 88, r: 13, op: 0.95 },
              { x: 438, y: 96, r: 13, op: 0.95 },
              { x: 314, y: 136, r: 15, op: 1 },
              { x: 88, y: 264, r: 11, op: 0.85 },
              { x: 438, y: 272, r: 11, op: 0.85 },
              { x: 314, y: 326, r: 18, op: 1 },
            ].map((node, idx) => (
              <g key={idx} opacity={node.op}>
                <circle cx={node.x} cy={node.y} r={node.r} fill="url(#nodeRadial)" />
                <circle cx={node.x} cy={node.y} r={2.2} fill="#ffffff" />
                <line
                  x1={node.x - node.r * 0.9}
                  y1={node.y}
                  x2={node.x + node.r * 0.9}
                  y2={node.y}
                  stroke="#ffffff"
                  strokeWidth="0.9"
                  strokeOpacity="0.8"
                />
                <line
                  x1={node.x}
                  y1={node.y - node.r * 0.9}
                  x2={node.x}
                  y2={node.y + node.r * 0.9}
                  stroke="#ffffff"
                  strokeWidth="0.9"
                  strokeOpacity="0.8"
                />
              </g>
            ))}
          </svg>
        </div>

        {/* Soft cyan ambient rim aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6%] rounded-full bg-cyan-200/20 blur-2xl"
        />

        {/* Realistic 3D Porcelain Molar Render */}
        <Image
          src="/images/molar-tooth.webp"
          alt="Realistic 3D anatomical white porcelain molar tooth with digital cyan holographic dental scan grid"
          width={465}
          height={710}
          preload={true}
          sizes="(max-width: 640px) 220px, (max-width: 1024px) 320px, 370px"
          className="tooth-enamel-filter relative z-10 h-full w-full object-contain select-none"
        />

        {/* Conformal Holographic Wireframe Grid on Left/Front Crown & Roots */}
        <svg
          aria-hidden="true"
          viewBox="0 0 465 710"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full mix-blend-screen"
        >
          <defs>
            {/* Soft mask so wireframe wraps organically on the left & lower-front enamel */}
            <radialGradient id="wireMaskGrad" cx="34%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="56%" stopColor="#ffffff" stopOpacity="0.58" />
              <stop offset="86%" stopColor="#ffffff" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
            <mask id="wireFadeMask">
              <rect width="465" height="710" fill="url(#wireMaskGrad)" />
            </mask>
            <linearGradient id="scanSweepGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#72e7ff" stopOpacity="0" />
              <stop offset="45%" stopColor="#94f1ff" stopOpacity="0.18" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#94f1ff" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#72e7ff" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g mask="url(#wireFadeMask)" stroke="#c7f6ff" strokeWidth="0.9" strokeOpacity="0.72">
            {/* Curved latitude contour lines following molar crown anatomy */}
            <path d="M52 145 C120 175, 220 185, 340 162" />
            <path d="M40 176 C118 212, 225 222, 355 196" />
            <path d="M34 208 C118 248, 228 258, 365 228" />
            <path d="M36 240 C122 282, 232 292, 368 258" />
            <path d="M44 272 C126 314, 234 322, 362 288" />
            <path d="M56 304 C132 344, 234 352, 354 316" />
            <path d="M70 336 C138 372, 232 378, 342 344" />
            <path d="M84 368 C142 398, 228 404, 330 372" />
            <path d="M96 400 C148 424, 224 430, 318 400" />
            <path d="M108 432 C152 452, 218 456, 306 428" />
            <path d="M116 464 C154 480, 214 484, 294 456" />
            <path d="M124 496 C158 510, 208 512, 282 486" />

            {/* Curved longitude contour ribs wrapping from upper cusps down roots */}
            <path d="M68 122 C44 215, 58 318, 102 440 C124 504, 138 564, 152 608" />
            <path d="M96 108 C72 208, 86 320, 124 446 C144 514, 158 574, 170 622" />
            <path d="M128 98 C108 202, 118 322, 152 452 C172 526, 186 590, 198 648" />
            <path d="M162 94 C146 202, 154 328, 184 460 C202 540, 214 606, 226 672" />
            <path d="M198 96 C188 206, 194 334, 218 468 C232 544, 240 612, 248 678" />
            <path d="M236 102 C228 212, 232 340, 250 474 C260 546, 266 610, 272 670" />
            <path d="M274 112 C268 220, 270 342, 282 468 C288 532, 294 590, 298 642" />
            <path d="M312 124 C308 228, 308 342, 314 454" />
          </g>

          {/* Animated Digital Laser Scan Beam sweeping over tooth */}
          <g data-scan-beam>
            <rect x="16" y="135" width="433" height="68" fill="url(#scanSweepGrad)" />
            <line
              x1="28"
              y1="169"
              x2="437"
              y2="169"
              stroke="#e6fbff"
              strokeWidth="1.5"
              strokeOpacity="0.92"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}
