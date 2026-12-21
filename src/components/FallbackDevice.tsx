import { STAGES } from '../data/stages';
import { useStore } from '../hooks/store';
import type { PartId } from '../types';

/** Flat cutaway drawing shown when WebGL is missing or the graphics context is lost. */
export function FallbackDevice() {
  const index = useStore((s) => s.stage);
  const ledOn = useStore((s) => s.ledOn);
  const stage = STAGES[index];
  if (stage.visibleParts !== 'all' || index === 5) return null;
  const lit = (p: PartId) => (stage.highlighted.includes(p) ? '#4c86ff' : '#3a4664');
  const light = (index === 2 || index === 3) && ledOn;
  const free = stage.layout === 'free';
  return (
    <div className="scene-layer" style={{ left: free ? '25%' : '36%', right: free ? '25%' : '3%', top: free ? '30%' : index === 4 ? '38%' : '10%', bottom: index === 3 ? '50%' : free ? '24%' : '14%' }}>
      <svg className="plot" viewBox="0 0 1000 620" role="img" aria-label="Cutaway drawing of the device">
        <rect x="60" y="60" width="880" height="500" rx="46" fill="#0d1322" stroke="#5b6b92" strokeWidth="3" />
        <path d="M60 128H640V60" fill="none" stroke="#5b6b92" strokeWidth="2" />
        <rect x="100" y="140" width="520" height="380" fill="#040509" stroke={lit('chamber')} strokeWidth="2" />
        {light && (
          <g fill="#fff">
            <path d="M175 250 300 440h110Z" opacity=".16" />
            <path d="M545 250 310 440h110Z" opacity=".16" />
            <path d="M320 430 340 200h40l20 230Z" opacity=".12" />
          </g>
        )}
        <rect x="290" y="150" width="140" height="22" rx="3" fill="#12306b" stroke={lit('sensor')} strokeWidth="3" />
        <rect x="340" y="172" width="40" height="14" fill="#11131a" stroke="#9fb0d6" />
        <circle cx="160" cy="236" r="18" fill={light ? '#fff' : '#9aa5bd'} stroke={lit('ledL')} strokeWidth="4" />
        <circle cx="560" cy="236" r="18" fill={light ? '#fff' : '#9aa5bd'} stroke={lit('ledR')} strokeWidth="4" />
        <path d="M270 490h180l-20-42H290Z" fill="#161b28" stroke={lit('holder')} strokeWidth="3" />
        {index > 0 && <rect x="312" y="428" width="96" height="24" rx="11" fill="#f2f4f8" />}
        <rect x="670" y="190" width="220" height="70" fill="#5a4424" />
        <circle cx="725" cy="225" r="18" fill="#101218" stroke={lit('transistor')} strokeWidth="4" />
        <rect x="780" y="206" width="70" height="13" rx="6" fill="#c9ab7c" stroke={lit('resistors')} strokeWidth="3" />
        <rect x="780" y="234" width="70" height="13" rx="6" fill="#c9ab7c" stroke={lit('resistors')} strokeWidth="3" />
        <rect x="670" y="390" width="230" height="80" rx="6" fill="#141821" stroke={lit('esp32')} strokeWidth="4" />
        <rect x="690" y="408" width="80" height="44" fill="#c3c9d4" />
        <rect x="892" y="416" width="52" height="28" rx="12" fill="#c3c9d4" stroke={lit('usb')} strokeWidth="4" />
        <path d="M430 160H650V420H670M780 390V260M670 225H590" fill="none" stroke="#4c86ff" strokeWidth="3" />
        {index > 0 && index < 9 && (
          <g className="strong" textAnchor="middle">
            {([[360, 136, 'AS7343'], [160, 290, 'LED'], [560, 290, 'LED'], [360, 516, 'Tablet holder'], [712, 180, 'PN2222A'], [832, 180, 'Resistors'], [785, 495, 'ESP32']] as const).map(([x, y, t]) => (
              <text key={t + x} className="strong" x={x} y={y} style={{ fontSize: 20 }}>{t}</text>
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}
