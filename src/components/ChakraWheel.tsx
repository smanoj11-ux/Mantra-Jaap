import { useMemo } from 'react';
import type { Mantra } from '../data/mantras';

interface Props {
  mantra: Mantra;
  activeIndex: number;
  onChakraClick: (index: number) => void;
}

const CHAKRAS = [
  { name: 'Muladhara', sanskrit: 'मूलाधार', color: '#dc2626', location: 'Base of spine', element: 'Earth', mantra: 'LAM' },
  { name: 'Svadhisthana', sanskrit: 'स्वाधिष्ठान', color: '#f97316', location: 'Lower abdomen', element: 'Water', mantra: 'VAM' },
  { name: 'Manipura', sanskrit: 'मणिपुर', color: '#fbbf24', location: 'Solar plexus', element: 'Fire', mantra: 'RAM' },
  { name: 'Anahata', sanskrit: 'अनाहत', color: '#10b981', location: 'Heart', element: 'Air', mantra: 'YAM' },
  { name: 'Vishuddha', sanskrit: 'विशुद्ध', color: '#3b82f6', location: 'Throat', element: 'Ether', mantra: 'HAM' },
  { name: 'Ajna', sanskrit: 'आज्ञा', color: '#6366f1', location: 'Third eye', element: 'Light', mantra: 'OM' },
  { name: 'Sahasrara', sanskrit: 'सहस्रार', color: '#a855f7', location: 'Crown', element: 'Consciousness', mantra: 'Silence' },
];

export default function ChakraWheel({ mantra, activeIndex, onChakraClick }: Props) {
  const chakraIndex = useMemo(() => {
    // Map mantra to chakra based on bija or characteristics
    const bijas: Record<string, number> = {
      'om': 5, 'hrim': 4, 'shrim': 2, 'klim': 4, 'aim': 5, 'gam': 0, 'dum': 0,
    };
    return bijas[mantra.id] ?? 3;
  }, [mantra]);

  return (
    <div className="relative w-64 h-64 mx-auto">
      <svg viewBox="0 0 300 300" className="w-full h-full">
        {/* Outer ring */}
        <circle cx="150" cy="150" r="140" fill="none" stroke="rgba(147, 51, 234, 0.2)" strokeWidth="1" />

        {/* Chakra circles */}
        {CHAKRAS.map((chakra, i) => {
          const angle = (i / 7) * Math.PI * 2 - Math.PI / 2;
          const radius = 100;
          const x = 150 + Math.cos(angle) * radius;
          const y = 150 + Math.sin(angle) * radius;
          const isActive = i === activeIndex || i === chakraIndex;
          const isPath = i <= chakraIndex;

          return (
            <g key={chakra.name} onClick={() => onChakraClick(i)} className="cursor-pointer">
              {/* Connection line to center */}
              <line
                x1="150"
                y1="150"
                x2={x}
                y2={y}
                stroke={isPath ? chakra.color : 'rgba(147, 51, 234, 0.1)'}
                strokeWidth={isPath ? 2 : 1}
                strokeDasharray={isActive ? 'none' : '4 4'}
              />

              {/* Chakra circle */}
              <circle
                cx={x}
                cy={y}
                r={isActive ? 22 : 18}
                fill={`${chakra.color}${isActive ? '44' : '22'}`}
                stroke={chakra.color}
                strokeWidth={isActive ? 3 : 2}
                className="transition-all duration-500"
              />

              {/* Petal decoration */}
              {Array.from({ length: i + 4 }, (_, j) => {
                const petalAngle = (j / (i + 4)) * Math.PI * 2;
                const px = x + Math.cos(petalAngle) * 28;
                const py = y + Math.sin(petalAngle) * 28;
                return (
                  <circle
                    key={j}
                    cx={px}
                    cy={py}
                    r="3"
                    fill={chakra.color}
                    opacity={isActive ? 0.8 : 0.4}
                  />
                );
              })}

              {/* Sanskrit symbol placeholder */}
              <text
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={chakra.color}
                fontSize="14"
                fontWeight="bold"
              >
                {i + 1}
              </text>
            </g>
          );
        })}

        {/* Center lotus */}
        <g>
          {Array.from({ length: 8 }, (_, i) => {
            const angle = (i / 8) * Math.PI * 2;
            return (
              <ellipse
                key={i}
                cx="150"
                cy="150"
                rx="8"
                ry="25"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.5"
                transform={`rotate(${(angle * 180) / Math.PI} 150 150)`}
                opacity="0.6"
              />
            );
          })}
          <circle cx="150" cy="150" r="15" fill="none" stroke="#fbbf24" strokeWidth="2" />
        </g>

        {/* Active chakra info */}
        <foreignObject x="0" y="260" width="300" height="40">
          <div className="text-center">
            <div className="font-cinzel text-sm font-bold" style={{ color: CHAKRAS[activeIndex].color }}>
              {CHAKRAS[activeIndex].name}
            </div>
            <div className="font-deva text-xs" style={{ color: `${CHAKRAS[activeIndex].color}cc` }}>
              {CHAKRAS[activeIndex].sanskrit}
            </div>
          </div>
        </foreignObject>
      </svg>
    </div>
  );
}

export function ChakraInfo({ index }: { index: number }) {
  const chakra = CHAKRAS[index];
  return (
    <div
      className="p-4 rounded-xl border"
      style={{
        background: `${chakra.color}11`,
        borderColor: `${chakra.color}55`,
      }}
    >
      <div className="flex items-center gap-3 mb-2">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold"
          style={{ background: chakra.color, color: '#fff' }}
        >
          {index + 1}
        </div>
        <div>
          <div className="font-cinzel text-sm font-bold" style={{ color: chakra.color }}>
            {chakra.name}
          </div>
          <div className="font-deva text-xs" style={{ color: chakra.color }}>
            {chakra.sanskrit}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <span className="text-purple-300/60">Location: </span>
          <span className="text-purple-100">{chakra.location}</span>
        </div>
        <div>
          <span className="text-purple-300/60">Element: </span>
          <span className="text-purple-100">{chakra.element}</span>
        </div>
        <div>
          <span className="text-purple-300/60">Bija: </span>
          <span className="text-amber-300 font-cinzel">{chakra.mantra}</span>
        </div>
      </div>
    </div>
  );
}
