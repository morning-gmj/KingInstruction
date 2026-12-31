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
  /** マップ上を歩いているときにトコトコ歩行＆足煙アニメーションを再生 */
  walking?: boolean;
  /** 逃走・援護急行・招集・鼓舞などの高速移動時にダッシュモーションを再生 */
  running?: boolean;
}

export const HeroSprite: React.FC<HeroSpriteProps> = ({
  jobId,
  pose = 'idle',
  facing = 'RIGHT',
  alt = '',
  className = 'w-10 h-10',
  dead = false,
  walking = false,
  running = false,
}) => {
  const { url, flipX } = getHeroDirectionalSprite(jobId, pose, facing);
  const isPng = url.endsWith('.png');
  const isMoving = !dead && (walking || running);
  const isDash = !dead && running;

  // 進行方向と逆側へ小さな足煙（ステップダスト）を控えめに蹴り上げる
  const dustVars: React.CSSProperties =
    facing === 'LEFT'
      ? ({ '--dust-x': '5.5px', '--dust-y': '-2.5px' } as React.CSSProperties)
      : facing === 'UP'
      ? ({ '--dust-x': '0px', '--dust-y': '4.5px' } as React.CSSProperties)
      : facing === 'DOWN'
      ? ({ '--dust-x': '0px', '--dust-y': '-4.5px' } as React.CSSProperties)
      : ({ '--dust-x': '-5.5px', '--dust-y': '-2.5px' } as React.CSSProperties);

  const dustOriginClass =
    facing === 'LEFT'
      ? 'right-[12%] bottom-[4%]'
      : facing === 'UP'
      ? 'left-1/2 -translate-x-1/2 bottom-[0%]'
      : facing === 'DOWN'
      ? 'left-1/2 -translate-x-1/2 bottom-[14%]'
      : 'left-[12%] bottom-[4%]';

  return (
    <span className={`relative inline-flex items-center justify-center select-none pointer-events-none ${className}`}>
      {/* 接地シャドウ（歩行中は跳ねに合わせて伸縮！） */}
      {!dead && (isPng || isMoving) && (
        <span
          aria-hidden="true"
          className={`absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[72%] h-[18%] rounded-full bg-black/55 blur-[2px] ${
            isDash ? 'run-shadow' : isMoving ? 'walk-shadow' : ''
          }`}
        />
      )}

      {/* 歩行・ダッシュ中の足元ステップダスト（控えめな足煙） */}
      {isMoving && (
        <>
          <span
            aria-hidden="true"
            style={dustVars}
            className={`absolute ${dustOriginClass} w-1.5 h-1.5 rounded-full bg-slate-200/65 blur-[0.5px] ${
              isDash ? 'run-dust-a bg-amber-200/75' : 'walk-dust-a'
            }`}
          />
          <span
            aria-hidden="true"
            style={dustVars}
            className={`absolute ${dustOriginClass} w-1 h-1 rounded-full bg-slate-300/55 blur-[0.5px] ${
              isDash ? 'run-dust-b bg-cyan-200/70' : 'walk-dust-b'
            }`}
          />
        </>
      )}

      {/* 歩行・ダッシュ・待機アニメーションラッパー（flipXとは別レイヤーで綺麗に合成！） */}
      <span
        className={`relative w-full h-full flex items-center justify-center ${
          dead
            ? ''
            : isDash
            ? 'char-run'
            : isMoving
            ? 'char-walk'
            : 'char-idle'
        }`}
      >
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
    </span>
  );
};
