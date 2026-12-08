import React from 'react';
import { CharacterConfig } from '../types/game';

interface CartoonCharacterProps {
  config: CharacterConfig;
  variant?: 'full' | 'token';
  mood?: 'happy' | 'celebrate' | 'oops';
  className?: string;
}

export const CartoonCharacter: React.FC<CartoonCharacterProps> = ({
  config,
  variant = 'full',
  mood = 'happy',
  className = '',
}) => {
  const {
    gender,
    skinTone,
    hairStyle,
    hairColor,
    outfitStyle,
    outfitColor,
    glasses,
    hat,
    backpack,
    shoes,
  } = config;

  const isToken = variant === 'token';
  const viewBox = isToken ? '15 10 90 92' : '0 0 120 155';

  // Helper to darken/lighten slightly using SVG overlays
  const shoeMainColor =
    shoes === 'boots'
      ? '#EAB308'
      : shoes === 'rocketboots'
      ? '#E11D48'
      : shoes === 'loafers'
      ? '#78350F'
      : outfitColor;

  return (
    <svg
      viewBox={viewBox}
      className={className}
      role="img"
      aria-label="Customized cartoon character"
    >
      {/* Backpacks (behind torso) */}
      {!isToken && backpack === 'rocket' && (
        <g>
          <rect x="24" y="76" width="14" height="30" rx="6" fill="#CBD5E1" stroke="#334155" strokeWidth="2" />
          <rect x="82" y="76" width="14" height="30" rx="6" fill="#CBD5E1" stroke="#334155" strokeWidth="2" />
          <path d="M24 84 L38 84 L31 70 Z" fill="#EF4444" stroke="#334155" strokeWidth="1.5" />
          <path d="M82 84 L96 84 L89 70 Z" fill="#EF4444" stroke="#334155" strokeWidth="1.5" />
          <path d="M27 106 L31 116 L35 106 Z" fill="#F59E0B" />
          <path d="M85 106 L89 116 L93 106 Z" fill="#F59E0B" />
        </g>
      )}
      {!isToken && backpack === 'science' && (
        <g>
          <rect x="25" y="74" width="70" height="38" rx="12" fill="#0EA5E9" stroke="#1E293B" strokeWidth="2.2" />
          <circle cx="30" cy="84" r="3" fill="#BAE6FD" />
          <circle cx="90" cy="84" r="3" fill="#BAE6FD" />
        </g>
      )}
      {!isToken && backpack === 'satchel' && (
        <g>
          <rect x="23" y="80" width="20" height="28" rx="6" fill="#92400E" stroke="#1E293B" strokeWidth="2" />
          <path d="M29 90 Q33 84 37 90 Q33 96 29 90 Z" fill="#22C55E" />
        </g>
      )}

      {/* Hair Back Layer */}
      {hairStyle === 'wavy' && (
        <path
          d="M27 52 C22 72 24 94 34 100 L86 100 C96 94 98 72 93 52 C90 28 30 28 27 52 Z"
          fill={hairColor}
          stroke="#1E293B"
          strokeWidth="2.2"
        />
      )}
      {hairStyle === 'pigtails' && (
        <g fill={hairColor} stroke="#1E293B" strokeWidth="2.2">
          <path d="M29 44 C14 48 10 74 20 84 C26 88 32 76 32 62 Z" />
          <path d="M91 44 C106 48 110 74 100 84 C94 88 88 76 88 62 Z" />
          <circle cx="29" cy="46" r="4.5" fill="#F43F5E" />
          <circle cx="91" cy="46" r="4.5" fill="#F43F5E" />
        </g>
      )}
      {hairStyle === 'buns' && (
        <g fill={hairColor} stroke="#1E293B" strokeWidth="2.2">
          <circle cx="31" cy="27" r="12" />
          <circle cx="89" cy="27" r="12" />
        </g>
      )}
      {hairStyle === 'bob' && (
        <path
          d="M27 50 C23 68 27 80 37 82 L83 82 C93 80 97 68 93 50 C90 26 30 26 27 50 Z"
          fill={hairColor}
          stroke="#1E293B"
          strokeWidth="2.2"
        />
      )}
      {hairStyle === 'curly' && (
        <g fill={hairColor} stroke="#1E293B" strokeWidth="2">
          <circle cx="30" cy="42" r="13" />
          <circle cx="90" cy="42" r="13" />
          <circle cx="42" cy="26" r="14" />
          <circle cx="78" cy="26" r="14" />
          <circle cx="60" cy="22" r="15" />
        </g>
      )}

      {/* Legs & Shoes (only in full body mode) */}
      {!isToken && (
        <g>
          {/* Legs */}
          <rect x="44" y="114" width="12" height="22" rx="5" fill="#334155" stroke="#1E293B" strokeWidth="2" />
          <rect x="64" y="114" width="12" height="22" rx="5" fill="#334155" stroke="#1E293B" strokeWidth="2" />

          {/* Shoes */}
          {shoes === 'boots' ? (
            <g>
              <path d="M41 128 L57 128 L57 143 L37 143 Q37 135 41 128 Z" fill={shoeMainColor} stroke="#1E293B" strokeWidth="2" />
              <path d="M63 128 L79 128 Q83 135 83 143 L63 143 Z" fill={shoeMainColor} stroke="#1E293B" strokeWidth="2" />
            </g>
          ) : shoes === 'rocketboots' ? (
            <g>
              <rect x="38" y="131" width="20" height="12" rx="5" fill={shoeMainColor} stroke="#1E293B" strokeWidth="2" />
              <rect x="62" y="131" width="20" height="12" rx="5" fill={shoeMainColor} stroke="#1E293B" strokeWidth="2" />
              <path d="M40 137 L34 134 L40 140 Z" fill="#FACC15" stroke="#1E293B" strokeWidth="1.2" />
              <path d="M80 137 L86 134 L80 140 Z" fill="#FACC15" stroke="#1E293B" strokeWidth="1.2" />
            </g>
          ) : shoes === 'loafers' ? (
            <g>
              <rect x="39" y="134" width="19" height="9" rx="4.5" fill={shoeMainColor} stroke="#1E293B" strokeWidth="2" />
              <rect x="62" y="134" width="19" height="9" rx="4.5" fill={shoeMainColor} stroke="#1E293B" strokeWidth="2" />
            </g>
          ) : (
            /* Sneakers */
            <g>
              <rect x="37" y="132" width="21" height="11" rx="5" fill={shoeMainColor} stroke="#1E293B" strokeWidth="2" />
              <rect x="62" y="132" width="21" height="11" rx="5" fill={shoeMainColor} stroke="#1E293B" strokeWidth="2" />
              <line x1="39" y1="140" x2="56" y2="140" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="64" y1="140" x2="81" y2="140" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {/* Arms */}
      <g>
        <path
          d={mood === 'celebrate' ? 'M38 82 Q22 68 24 54' : 'M38 82 Q25 94 28 106'}
          fill="none"
          stroke={outfitStyle === 'labcoat' ? '#FFFFFF' : outfitColor}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d={mood === 'celebrate' ? 'M38 82 Q22 68 24 54' : 'M38 82 Q25 94 28 106'}
          fill="none"
          stroke="#1E293B"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.15"
        />
        <circle cx={mood === 'celebrate' ? 24 : 28} cy={mood === 'celebrate' ? 54 : 106} r="5.5" fill={skinTone} stroke="#1E293B" strokeWidth="2" />

        <path
          d={mood === 'celebrate' ? 'M82 82 Q98 68 96 54' : 'M82 82 Q95 94 92 106'}
          fill="none"
          stroke={outfitStyle === 'labcoat' ? '#FFFFFF' : outfitColor}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <circle cx={mood === 'celebrate' ? 96 : 92} cy={mood === 'celebrate' ? 54 : 106} r="5.5" fill={skinTone} stroke="#1E293B" strokeWidth="2" />
      </g>

      {/* Torso / Outfit */}
      <g>
        <path
          d="M38 78 C38 72 82 72 82 78 L86 116 C86 119 34 119 34 116 Z"
          fill={outfitStyle === 'labcoat' ? '#FFFFFF' : outfitColor}
          stroke="#1E293B"
          strokeWidth="2.2"
        />

        {/* Outfit details */}
        {outfitStyle === 'labcoat' && (
          <g>
            <path d="M52 75 L60 95 L68 75 Z" fill={outfitColor} />
            <line x1="60" y1="95" x2="60" y2="117" stroke="#94A3B8" strokeWidth="1.8" />
            <rect x="66" y="96" width="11" height="11" rx="2" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.2" />
            <line x1="69" y1="96" x2="69" y2="91" stroke={outfitColor} strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {outfitStyle === 'explorer' && (
          <g>
            <rect x="42" y="75" width="14" height="41" rx="2" fill="#D97706" opacity="0.85" />
            <rect x="64" y="75" width="14" height="41" rx="2" fill="#D97706" opacity="0.85" />
            <circle cx="49" cy="100" r="3" fill="#FEF3C7" />
            <circle cx="71" cy="100" r="3" fill="#FEF3C7" />
          </g>
        )}

        {outfitStyle === 'spacetee' && (
          <g>
            <circle cx="60" cy="95" r="9" fill="#FDE047" stroke="#1E293B" strokeWidth="1.5" />
            <ellipse cx="60" cy="95" rx="15" ry="4" fill="none" stroke="#FFFFFF" strokeWidth="2" transform="rotate(-18 60 95)" />
          </g>
        )}

        {outfitStyle === 'hoodie' && (
          <g>
            <path d="M46 75 Q60 85 74 75" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
            <line x1="54" y1="81" x2="54" y2="91" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="66" y1="81" x2="66" y2="91" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <rect x="45" y="100" width="30" height="13" rx="5" fill="#0F172A" opacity="0.16" />
          </g>
        )}

        {outfitStyle === 'overalls' && (
          <g>
            <rect x="42" y="88" width="36" height="29" rx="3" fill="#2563EB" stroke="#1E293B" strokeWidth="1.8" />
            <rect x="45" y="75" width="6" height="15" fill="#2563EB" stroke="#1E293B" strokeWidth="1.5" />
            <rect x="69" y="75" width="6" height="15" fill="#2563EB" stroke="#1E293B" strokeWidth="1.5" />
            <circle cx="48" cy="90" r="2" fill="#FACC15" />
            <circle cx="72" cy="90" r="2" fill="#FACC15" />
          </g>
        )}

        {outfitStyle === 'varsity' && (
          <g>
            <path d="M59 75 L59 117" stroke="#FFFFFF" strokeWidth="3" />
            <rect x="40" y="76" width="14" height="39" fill="#FFFFFF" opacity="0.25" />
            <circle cx="48" cy="90" r="4.5" fill="#FDE047" />
          </g>
        )}
      </g>

      {/* Neck */}
      <rect x="54" y="66" width="12" height="12" rx="4" fill={skinTone} />

      {/* Ears */}
      <circle cx="31" cy="52" r="5.5" fill={skinTone} stroke="#1E293B" strokeWidth="2" />
      <circle cx="89" cy="52" r="5.5" fill={skinTone} stroke="#1E293B" strokeWidth="2" />

      {/* Head */}
      <rect
        x="32"
        y="24"
        width="56"
        height="50"
        rx="25"
        fill={skinTone}
        stroke="#1E293B"
        strokeWidth="2.2"
      />

      {/* Rosy cheeks */}
      <ellipse cx="42" cy="56" rx="4.5" ry="2.6" fill="#FB7185" opacity="0.4" />
      <ellipse cx="78" cy="56" rx="4.5" ry="2.6" fill="#FB7185" opacity="0.4" />

      {/* Eyes */}
      <g>
        <circle cx="47" cy="49" r="3.8" fill="#0F172A" />
        <circle cx="73" cy="49" r="3.8" fill="#0F172A" />
        <circle cx="48.2" cy="47.7" r="1.3" fill="#FFFFFF" />
        <circle cx="74.2" cy="47.7" r="1.3" fill="#FFFFFF" />
        {gender === 'girl' && (
          <g stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round">
            <line x1="43" y1="47" x2="40.5" y2="44.5" />
            <line x1="77" y1="47" x2="79.5" y2="44.5" />
          </g>
        )}
      </g>

      {/* Eyebrows */}
      <path d="M42 42 Q47 39 52 42" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M68 42 Q73 39 78 42" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />

      {/* Mouth */}
      {mood === 'oops' ? (
        <circle cx="60" cy="61" r="3.8" fill="#E11D48" stroke="#1E293B" strokeWidth="1.6" />
      ) : mood === 'celebrate' ? (
        <path d="M51 58 Q60 68 69 58 Z" fill="#E11D48" stroke="#1E293B" strokeWidth="1.6" />
      ) : (
        <path d="M52 59 Q60 66 68 59" fill="none" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
      )}

      {/* Hair Front Bangs */}
      {(hairStyle === 'wavy' || hairStyle === 'pigtails' || hairStyle === 'buns') && (
        <path
          d="M31 44 C31 24 44 19 60 19 C76 19 89 24 89 44 C82 35 72 34 60 39 C48 34 38 35 31 44 Z"
          fill={hairColor}
          stroke="#1E293B"
          strokeWidth="2.2"
        />
      )}
      {hairStyle === 'bob' && (
        <path
          d="M31 43 C32 23 45 19 60 19 C75 19 88 23 89 43 L76 38 L66 41 L55 37 L42 41 Z"
          fill={hairColor}
          stroke="#1E293B"
          strokeWidth="2.2"
        />
      )}
      {hairStyle === 'curly' && (
        <g fill={hairColor} stroke="#1E293B" strokeWidth="2">
          <circle cx="38" cy="29" r="9" />
          <circle cx="52" cy="24" r="10" />
          <circle cx="68" cy="24" r="10" />
          <circle cx="82" cy="29" r="9" />
        </g>
      )}
      {hairStyle === 'spiky' && (
        <path
          d="M32 42 L29 29 L40 31 L46 16 L57 27 L64 14 L73 27 L85 19 L84 32 L92 31 L88 42 C78 33 42 33 32 42 Z"
          fill={hairColor}
          stroke="#1E293B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {hairStyle === 'sidepart' && (
        <path
          d="M31 44 C30 22 47 18 63 19 C79 20 89 28 89 43 C78 37 64 31 48 39 C40 42 35 42 31 44 Z"
          fill={hairColor}
          stroke="#1E293B"
          strokeWidth="2.2"
        />
      )}
      {hairStyle === 'short' && (
        <path
          d="M32 42 C32 22 46 19 60 19 C74 19 88 22 88 42 C80 34 70 33 60 33 C50 33 40 34 32 42 Z"
          fill={hairColor}
          stroke="#1E293B"
          strokeWidth="2.2"
        />
      )}

      {/* Glasses */}
      {glasses === 'round' && (
        <g fill="rgba(255,255,255,0.28)" stroke="#1E293B" strokeWidth="2.2">
          <circle cx="47" cy="49" r="8.5" />
          <circle cx="73" cy="49" r="8.5" />
          <line x1="55.5" y1="49" x2="64.5" y2="49" />
        </g>
      )}
      {glasses === 'goggles' && (
        <g>
          <rect x="35" y="40" width="23" height="17" rx="6" fill="rgba(125,211,252,0.45)" stroke="#0284C7" strokeWidth="2.5" />
          <rect x="62" y="40" width="23" height="17" rx="6" fill="rgba(125,211,252,0.45)" stroke="#0284C7" strokeWidth="2.5" />
          <line x1="58" y1="48" x2="62" y2="48" stroke="#0284C7" strokeWidth="3" />
        </g>
      )}
      {glasses === 'star' && (
        <g fill="rgba(253,224,71,0.22)" stroke="#DB2777" strokeWidth="2.1">
          <polygon points="47,39 50,45 57,46 52,51 53,58 47,54 41,58 42,51 37,46 44,45" />
          <polygon points="73,39 76,45 83,46 78,51 79,58 73,54 67,58 68,51 63,46 70,45" />
          <line x1="55" y1="48" x2="65" y2="48" />
        </g>
      )}

      {/* Hats */}
      {hat === 'cap' && (
        <g>
          <path d="M31 28 C33 13 87 13 89 28 Z" fill="#0284C7" stroke="#1E293B" strokeWidth="2" />
          <path d="M27 28 L97 28 C97 32 82 33 60 32 C38 31 27 31 27 28 Z" fill="#0369A1" stroke="#1E293B" strokeWidth="2" />
        </g>
      )}
      {hat === 'grad' && (
        <g>
          <polygon points="60,6 94,18 60,29 26,18" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
          <rect x="42" y="21" width="36" height="8" rx="2" fill="#334155" stroke="#0F172A" strokeWidth="1.6" />
          <line x1="88" y1="19" x2="88" y2="35" stroke="#FACC15" strokeWidth="2.4" />
          <circle cx="88" cy="36" r="3" fill="#FACC15" />
        </g>
      )}
      {hat === 'beanie' && (
        <g>
          <path d="M32 30 C34 11 86 11 88 30 Z" fill="#EA580C" stroke="#1E293B" strokeWidth="2" />
          <rect x="30" y="25" width="60" height="8" rx="4" fill="#F97316" stroke="#1E293B" strokeWidth="2" />
          <circle cx="60" cy="11" r="5" fill="#FDE047" stroke="#1E293B" strokeWidth="1.8" />
        </g>
      )}
      {hat === 'bow' && (
        <g transform="translate(76, 16)">
          <path d="M0 8 L-11 1 L-11 15 Z" fill="#EC4899" stroke="#1E293B" strokeWidth="1.8" />
          <path d="M0 8 L11 1 L11 15 Z" fill="#EC4899" stroke="#1E293B" strokeWidth="1.8" />
          <circle cx="0" cy="8" r="4" fill="#FDE047" stroke="#1E293B" strokeWidth="1.6" />
        </g>
      )}
    </svg>
  );
};
