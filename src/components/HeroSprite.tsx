import React from 'react';
import { ActionPose, getHeroSpriteUrl } from '../game/assets';
import { JobId } from '../game/types';

interface HeroSpriteProps {
  jobId: JobId;
  pose?: ActionPose;
  alt?: string;
  className?: string;
  dead?: boolean;
}

export const HeroSprite: React.FC<HeroSpriteProps> = ({
  jobId,
  pose = 'idle',
  alt = '',
  className = 'w-10 h-10',
  dead = false,
}) => {
  return (
    <img
      src={getHeroSpriteUrl(jobId, pose)}
      alt={alt}
      draggable={false}
      className={`object-contain select-none pointer-events-none ${
        dead ? 'grayscale opacity-50' : ''
      } ${className}`}
    />
  );
};
