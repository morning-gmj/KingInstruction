import React from 'react';
import { ActionPose, getHeroDirectionalSprite } from '../game/assets';
import { FacingDir, JobId } from '../game/types';

interface HeroSpriteProps {
  jobId: JobId;
  pose?: ActionPose;
  facing?: FacingDir;
  alt?: string;
  className?: string;
  dead?: boolean;
}

export const HeroSprite: React.FC<HeroSpriteProps> = ({
  jobId,
  pose = 'idle',
  facing = 'RIGHT',
  alt = '',
  className = 'w-10 h-10',
  dead = false,
}) => {
  const { url, flipX } = getHeroDirectionalSprite(jobId, pose, facing);
  const isPng = url.endsWith('.png');
  return (
    <span className={`relative inline-flex items-center justify-center select-none pointer-events-none ${className}`}>
      {/* PNGキャラにも統一された立体接地シャドウ＆トップリム光を付与 */}
      {isPng && !dead && (
        <span
          aria-hidden="true"
          className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[74%] h-[18%] rounded-full bg-black/55 blur-[2px]"
        />
      )}
      <img
        src={url}
        alt={alt}
        draggable={false}
        style={{
          transform: flipX ? 'scaleX(-1)' : undefined,
          filter: dead
            ? 'grayscale(1) opacity(0.5)'
            : isPng
            ? 'contrast(1.06) saturate(1.08) drop-shadow(0 4px 4px rgba(2,6,23,0.78)) drop-shadow(-1px -1px 1px rgba(255,244,214,0.32))'
            : 'drop-shadow(0 3px 3px rgba(2,6,23,0.55))',
        }}
        className="relative w-full h-full object-contain select-none pointer-events-none"
      />
    </span>
  );
};
