import type { Mantra } from '../data/mantras';
import { CATEGORIES } from '../data/mantras';

interface Props {
  mantra: Mantra;
  isActive: boolean;
  isFavorite: boolean;
  onSelect: () => void;
  onToggleFavorite: () => void;
  practiceCount: number;
}

export default function MantraCard({ mantra, isActive, isFavorite, onSelect, onToggleFavorite, practiceCount }: Props) {
  const category = CATEGORIES[mantra.category];

  return (
    <div
      onClick={onSelect}
      className={`relative p-4 rounded-2xl border cursor-pointer transition-all duration-300 group ${
        isActive ? 'scale-[1.02]' : 'hover:scale-[1.01]'
      }`}
      style={{
        background: isActive
          ? `linear-gradient(135deg, ${mantra.color}33, rgba(10, 5, 30, 0.9))`
          : 'rgba(10, 5, 30, 0.6)',
        borderColor: isActive ? mantra.color : 'rgba(147, 51, 234, 0.2)',
        boxShadow: isActive ? `0 0 30px ${mantra.color}44` : 'none',
      }}
    >
      {/* Favorite star */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite();
        }}
        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center hover:scale-110 transition-transform"
      >
        <span className={`text-lg ${isFavorite ? 'text-amber-400' : 'text-purple-400/40'}`}>
          {isFavorite ? '★' : '☆'}
        </span>
      </button>

      {/* Icon */}
      <div
        className="w-14 h-14 rounded-xl flex items-center justify-center text-3xl mb-3"
        style={{
          background: `radial-gradient(circle, ${mantra.color}44, transparent)`,
          border: `2px solid ${mantra.color}66`,
        }}
      >
        {mantra.icon}
      </div>

      {/* Name */}
      <h3
        className="font-cinzel text-base font-bold tracking-wider mb-1"
        style={{ color: mantra.color }}
      >
        {mantra.name}
      </h3>

      {/* Sanskrit */}
      <p className="font-deva text-sm text-purple-100/80 mb-2 line-clamp-1">
        {mantra.sanskrit}
      </p>

      {/* Category badge */}
      <span
        className="inline-block px-2 py-0.5 rounded-full text-[10px] font-cinzel tracking-wider mb-2"
        style={{
          background: `${category.color}22`,
          color: category.color,
          border: `1px solid ${category.color}44`,
        }}
      >
        {category.icon} {category.label.split(' ')[0]}
      </span>

      {/* Stats */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-purple-300/60">
          {mantra.difficulty}
        </span>
        <span className="text-purple-300/60">
          {mantra.recommendedCount}×
        </span>
        <span className="text-amber-300/80 font-cinzel">
          {practiceCount > 0 ? `${practiceCount} chants` : 'New'}
        </span>
      </div>

      {/* Active indicator */}
      {isActive && (
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-1 rounded-full"
          style={{ background: mantra.color, boxShadow: `0 0 10px ${mantra.color}` }}
        />
      )}
    </div>
  );
}
