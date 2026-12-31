import React, { useId } from 'react';
import { AttackVfxKind } from '../game/types';

interface AttackVfxBurstProps {
  kind: AttackVfxKind;
  size?: number;
  damage?: number;
  isCrit?: boolean;
  /** 飛翔体（弓・雷・炎弾など）の発射方向角度（度） */
  angleDeg?: number;
  className?: string;
}

/**
 * 立体感・多層ブルーム・パース付き衝撃波で構成した武器・魔法エフェクト
 * （＋や×などの単純記号は一切使わず、光の質感・奥行き・粒子で表現）
 */
export const AttackVfxBurst: React.FC<AttackVfxBurstProps> = ({
  kind,
  size = 86,
  damage,
  isCrit = false,
  angleDeg = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const s = isCrit ? Math.round(size * 1.18) : size;

  return (
    <div
      style={{ width: `${s}px`, height: `${s}px` }}
      className={`pointer-events-none relative flex items-center justify-center select-none ${className}`}
    >
      {/* 剣・刀・短剣：3D湾曲スラッシュリボン＋金属ハイライト＋飛び散る火花 */}
      {kind === 'SLASH' && (
        <svg viewBox="0 0 140 140" className="w-full h-full vfx-slash overflow-visible">
          <defs>
            <linearGradient id={`sl_out_${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0" />
              <stop offset="35%" stopColor="#38bdf8" stopOpacity="0.92" />
              <stop offset="72%" stopColor="#e0f2fe" stopOpacity="1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
            </linearGradient>
            <linearGradient id={`sl_core_${uid}`} x1="10%" y1="90%" x2="95%" y2="10%">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={`sl_glow_${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#0ea5e9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0" />
            </radialGradient>
            <filter id={`sl_bloom_${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* 3Dパース衝撃波楕円 */}
          <ellipse
            cx="70"
            cy="78"
            rx="54"
            ry="18"
            transform="rotate(-24 70 78)"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.5"
            opacity="0.55"
          />
          <circle cx="70" cy="70" r="46" fill={`url(#sl_glow_${uid})`} />
          {/* 主斬撃：奥行きのある立体三日月ブレード */}
          <g filter={`url(#sl_bloom_${uid})`}>
            <path
              d="M14 106 C38 56, 76 26, 128 18 C98 46, 62 78, 28 118 C20 118, 14 114, 14 106 Z"
              fill={`url(#sl_out_${uid})`}
            />
            <path
              d="M24 102 C50 62, 82 36, 122 24 C96 50, 64 78, 34 108 Z"
              fill={`url(#sl_core_${uid})`}
            />
            {/* 追い風サブアーク */}
            <path
              d="M28 122 C60 88, 92 60, 130 42 C100 68, 70 96, 42 124 Z"
              fill="#7dd3fc"
              opacity="0.65"
            />
          </g>
          {/* 立体火花パーティクル */}
          <ellipse cx="112" cy="30" rx="6" ry="2.2" transform="rotate(-38 112 30)" fill="#ffffff" />
          <ellipse cx="96" cy="52" rx="4.5" ry="1.8" transform="rotate(-32 96 52)" fill="#fef08a" />
          <ellipse cx="46" cy="88" rx="5" ry="2" transform="rotate(-44 46 88)" fill="#bae6fd" />
          <circle cx="82" cy="28" r="2.6" fill="#fef9c3" />
          <circle cx="34" cy="74" r="2.2" fill="#e0f2fe" />
        </svg>
      )}

      {/* 炎・爆弾・錬金：立体ボリューム火球爆裂＋地面熱波リング＋舞い上がる火の粉 */}
      {kind === 'FIRE' && (
        <svg viewBox="0 0 140 140" className="w-full h-full vfx-burst overflow-visible">
          <defs>
            <radialGradient id={`fr_halo_${uid}`} cx="50%" cy="54%" r="52%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#fb923c" stopOpacity="0.82" />
              <stop offset="70%" stopColor="#dc2626" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`fr_core_${uid}`} cx="44%" cy="40%" r="54%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="35%" stopColor="#fef08a" />
              <stop offset="72%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#991b1b" />
            </radialGradient>
            <radialGradient id={`fr_smoke_${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#7c2d12" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#1c0a05" stopOpacity="0" />
            </radialGradient>
            <filter id={`fr_bloom_${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* 3Dパース地面熱波リング */}
          <ellipse
            cx="70"
            cy="104"
            rx="54"
            ry="18"
            fill="none"
            stroke="#fb923c"
            strokeWidth="4"
            opacity="0.72"
          />
          <ellipse
            cx="70"
            cy="104"
            rx="40"
            ry="12"
            fill={`url(#fr_smoke_${uid})`}
          />
          {/* 膨張する熱気オーラ */}
          <circle cx="70" cy="68" r="58" fill={`url(#fr_halo_${uid})`} />
          {/* 立体渦巻き火炎層 */}
          <g filter={`url(#fr_bloom_${uid})`}>
            <path
              d="M70 12 C94 34, 114 54, 108 82 C102 104, 86 114, 70 112 C50 114, 34 102, 32 80 C28 54, 48 34, 70 12 Z"
              fill="#dc2626"
              opacity="0.88"
            />
            <path
              d="M44 42 C30 56, 22 76, 38 96 C46 84, 54 78, 62 72 Z"
              fill="#f97316"
            />
            <path
              d="M98 40 C114 56, 118 78, 100 98 C94 84, 86 76, 78 70 Z"
              fill="#fb923c"
            />
            {/* 白熱する3D立体火球コア（左上ハイライト） */}
            <ellipse cx="70" cy="74" rx="31" ry="34" fill={`url(#fr_core_${uid})`} />
            <ellipse cx="62" cy="64" rx="14" ry="17" fill="#ffffff" opacity="0.85" />
          </g>
          {/* 飛び散る立体火の粉 */}
          <ellipse cx="26" cy="40" rx="5" ry="2.2" transform="rotate(-35 26 40)" fill="#fef08a" />
          <ellipse cx="114" cy="36" rx="5.5" ry="2.4" transform="rotate(32 114 36)" fill="#fde047" />
          <ellipse cx="108" cy="96" rx="4.5" ry="2" transform="rotate(24 108 96)" fill="#fb923c" />
          <circle cx="32" cy="96" r="3.5" fill="#fef08a" />
          <circle cx="72" cy="18" r="3.2" fill="#ffffff" />
        </svg>
      )}

      {/* 氷結：多面体3D氷晶スパイアクラスタ＋地面凍気リング＋ダイヤモンドダスト */}
      {kind === 'ICE' && (
        <svg viewBox="0 0 140 140" className="w-full h-full vfx-burst overflow-visible">
          <defs>
            <linearGradient id={`ic_l_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#7dd3fc" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
            <linearGradient id={`ic_r_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="55%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
            <radialGradient id={`ic_mist_${uid}`} cx="50%" cy="62%" r="50%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.82" />
              <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0" />
            </radialGradient>
            <filter id={`ic_bloom_${uid}`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* 3Dパース地面氷結リング */}
          <ellipse cx="70" cy="106" rx="54" ry="16" fill={`url(#ic_mist_${uid})`} stroke="#7dd3fc" strokeWidth="2.5" opacity="0.8" />
          <ellipse cx="70" cy="106" rx="34" ry="9" fill="none" stroke="#e0f2fe" strokeWidth="1.8" opacity="0.7" />
          {/* 3D多面体クリスタル氷柱クラスタ（明暗2面で彫刻的立体感！） */}
          <g filter={`url(#ic_bloom_${uid})`}>
            {/* 左斜め氷柱 */}
            <polygon points="34,34 56,104 42,106 24,58" fill={`url(#ic_l_${uid})`} />
            <polygon points="34,34 62,98 56,104" fill={`url(#ic_r_${uid})`} />
            {/* 右斜め氷柱 */}
            <polygon points="108,38 96,106 82,102 98,52" fill={`url(#ic_l_${uid})`} />
            <polygon points="108,38 116,62 96,106" fill={`url(#ic_r_${uid})`} />
            {/* 中央メイン巨大氷晶 */}
            <polygon points="70,12 52,58 60,108 70,112" fill={`url(#ic_l_${uid})`} />
            <polygon points="70,12 88,58 80,108 70,112" fill={`url(#ic_r_${uid})`} />
            {/* 中央稜線スペキュラ光沢 */}
            <line x1="70" y1="14" x2="70" y2="108" stroke="#ffffff" strokeWidth="2.5" opacity="0.95" />
          </g>
          {/* 舞い散る氷片 */}
          <polygon points="22,30 30,24 27,36" fill="#e0f2fe" />
          <polygon points="118,28 124,38 112,35" fill="#bae6fd" />
          <polygon points="114,82 122,88 110,92" fill="#ffffff" />
          <circle cx="50" cy="24" r="2.6" fill="#ffffff" />
          <circle cx="94" cy="26" r="2.4" fill="#bae6fd" />
        </svg>
      )}

      {/* 雷撃・魔導銃・魔導キャノン：立体プラズマ落雷＋枝分かれ放電＋地面放電クレーター */}
      {kind === 'LIGHTNING' && (
        <svg viewBox="0 0 140 140" className="w-full h-full vfx-lightning overflow-visible">
          <defs>
            <radialGradient id={`lt_glow_${uid}`} cx="50%" cy="55%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="35%" stopColor="#fde047" stopOpacity="0.55" />
              <stop offset="70%" stopColor="#38bdf8" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0" />
            </radialGradient>
            <filter id={`lt_bloom_${uid}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* 3D地面プラズマ放電リング */}
          <ellipse cx="70" cy="112" rx="50" ry="15" fill="none" stroke="#38bdf8" strokeWidth="3.5" opacity="0.85" />
          <ellipse cx="70" cy="112" rx="28" ry="8" fill="#fef08a" opacity="0.45" />
          <circle cx="70" cy="72" r="54" fill={`url(#lt_glow_${uid})`} />
          <g filter={`url(#lt_bloom_${uid})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* 青白プラズマ外郭 */}
            <polyline points="84,4 54,48 76,52 46,94 70,96 64,118" stroke="#38bdf8" strokeWidth="11" opacity="0.8" />
            {/* 黄金中層 */}
            <polyline points="84,4 54,48 76,52 46,94 70,96 64,118" stroke="#fef08a" strokeWidth="6" />
            {/* 純白高圧コア */}
            <polyline points="84,4 54,48 76,52 46,94 70,96 64,118" stroke="#ffffff" strokeWidth="2.8" />
            {/* 枝分かれ放電アーク */}
            <polyline points="54,48 26,64 36,78" stroke="#67e8f9" strokeWidth="3" />
            <polyline points="76,52 108,42 118,58" stroke="#fef08a" strokeWidth="2.8" />
            <polyline points="68,94 104,104 114,96" stroke="#38bdf8" strokeWidth="2.6" />
          </g>
          <circle cx="64" cy="112" r="9" fill="#ffffff" opacity="0.92" />
        </svg>
      )}

      {/* 弓・手裏剣・魔導弾：立体エネルギー矢＋円錐ソニック衝撃波＋着弾スパーク */}
      {kind === 'ARROW' && (
        <svg
          viewBox="0 0 140 140"
          className="w-full h-full vfx-arrow overflow-visible"
          style={{ transform: `rotate(${angleDeg}deg)` }}
        >
          <defs>
            <linearGradient id={`ar_trail_${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0" />
              <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.85" />
              <stop offset="85%" stopColor="#fef08a" stopOpacity="1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
            </linearGradient>
            <radialGradient id={`ar_hit_${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#fde047" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
            <filter id={`ar_bloom_${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* 着弾点エネルギー閃光 */}
          <circle cx="110" cy="70" r="28" fill={`url(#ar_hit_${uid})`} />
          {/* 3Dソニック衝撃リング（進行方向に垂直な楕円） */}
          <ellipse cx="96" cy="70" rx="8" ry="26" fill="none" stroke="#7dd3fc" strokeWidth="3" opacity="0.85" />
          <ellipse cx="72" cy="70" rx="6" ry="18" fill="none" stroke="#bae6fd" strokeWidth="2" opacity="0.55" />
          <g filter={`url(#ar_bloom_${uid})`}>
            {/* 空気を切り裂く円錐スリップストリーム */}
            <polygon points="10,70 116,56 128,70 116,84" fill={`url(#ar_trail_${uid})`} opacity="0.5" />
            {/* 立体矢軸＆鏃 */}
            <path d="M12 67 L106 66 L106 74 L12 73 Z" fill={`url(#ar_trail_${uid})`} />
            <polygon points="132,70 98,55 106,70 98,85" fill="#ffffff" stroke="#38bdf8" strokeWidth="2.5" />
            {/* 矢羽根気流 */}
            <path d="M22 68 L8 54 L28 62 Z M22 72 L8 86 L28 78 Z" fill="#67e8f9" opacity="0.9" />
          </g>
          {/* 飛散スパーク */}
          <line x1="112" y1="62" x2="128" y2="46" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="112" y1="78" x2="128" y2="94" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="104" y1="54" x2="114" y2="38" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}

      {/* 聖光・星炎・召喚：立体降臨ライトピラー＋多重3D聖光リング＋上昇する光の羽粒 */}
      {kind === 'HOLY' && (
        <svg viewBox="0 0 140 140" className="w-full h-full vfx-burst overflow-visible">
          <defs>
            <linearGradient id={`hl_beam_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0" />
              <stop offset="25%" stopColor="#fde047" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="75%" stopColor="#fde047" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={`hl_orb_${uid}`} cx="50%" cy="55%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="42%" stopColor="#fef08a" stopOpacity="0.62" />
              <stop offset="80%" stopColor="#f59e0b" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#b45309" stopOpacity="0" />
            </radialGradient>
            <filter id={`hl_bloom_${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* 3Dパース地面聖域リング */}
          <ellipse cx="70" cy="112" rx="54" ry="16" fill={`url(#hl_orb_${uid})`} stroke="#fde047" strokeWidth="2.5" opacity="0.88" />
          <ellipse cx="70" cy="112" rx="34" ry="9" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.8" />
          {/* 立体円筒光柱 */}
          <g filter={`url(#hl_bloom_${uid})`}>
            <rect x="34" y="4" width="72" height="114" rx="28" fill={`url(#hl_beam_${uid})`} />
            <ellipse cx="70" cy="70" rx="32" ry="32" fill={`url(#hl_orb_${uid})`} />
            {/* 光柱を螺旋状に巻く3Dリボン */}
            <path
              d="M36 96 C54 84, 86 78, 104 66"
              fill="none"
              stroke="#fef9c3"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M38 56 C58 44, 84 38, 102 26"
              fill="none"
              stroke="#fde047"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </g>
          {/* 舞い上がる光の粒子 */}
          <circle cx="34" cy="40" r="3.5" fill="#fef9c3" />
          <circle cx="106" cy="48" r="4" fill="#fde047" />
          <circle cx="48" cy="22" r="2.6" fill="#ffffff" />
          <circle cx="96" cy="88" r="3" fill="#fef08a" />
          <circle cx="28" cy="84" r="2.8" fill="#fde047" />
        </svg>
      )}

      {/* 暗黒・深淵・魔王：3D次元の裂け目渦＋三連魔爪の湾曲斬裂＋紫紅瘴気（単純な×記号は廃止！） */}
      {kind === 'DARK' && (
        <svg viewBox="0 0 140 140" className="w-full h-full vfx-slash overflow-visible">
          <defs>
            <radialGradient id={`dk_vortex_${uid}`} cx="50%" cy="50%" r="52%">
              <stop offset="0%" stopColor="#090314" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#581c87" stopOpacity="0.78" />
              <stop offset="78%" stopColor="#e11d48" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#4c0519" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`dk_claw_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f0abfc" stopOpacity="0.1" />
              <stop offset="45%" stopColor="#f43f5e" stopOpacity="1" />
              <stop offset="75%" stopColor="#fde047" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#701a75" stopOpacity="0" />
            </linearGradient>
            <filter id={`dk_bloom_${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.8" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* 深淵の3D空間歪み渦 */}
          <circle cx="70" cy="70" r="56" fill={`url(#dk_vortex_${uid})`} />
          <ellipse
            cx="70"
            cy="70"
            rx="54"
            ry="20"
            transform="rotate(-28 70 70)"
            fill="none"
            stroke="#c026d3"
            strokeWidth="3.5"
            opacity="0.75"
          />
          <ellipse
            cx="70"
            cy="70"
            rx="42"
            ry="14"
            transform="rotate(22 70 70)"
            fill="none"
            stroke="#f43f5e"
            strokeWidth="2.5"
            opacity="0.7"
          />
          {/* 三連の立体湾曲クロー斬裂リボン */}
          <g filter={`url(#dk_bloom_${uid})`}>
            <path d="M22 34 C54 48, 86 72, 118 106 C86 84, 54 62, 18 44 Z" fill={`url(#dk_claw_${uid})`} />
            <path d="M36 20 C68 38, 98 62, 126 92 C96 72, 66 50, 32 30 Z" fill={`url(#dk_claw_${uid})`} />
            <path d="M14 52 C46 66, 76 88, 104 120 C76 98, 44 76, 12 62 Z" fill={`url(#dk_claw_${uid})`} />
          </g>
          {/* 漂う深淵の瘴気粒 */}
          <circle cx="32" cy="96" r="4" fill="#c084fc" opacity="0.85" />
          <circle cx="108" cy="36" r="4.5" fill="#fb7185" opacity="0.85" />
          <circle cx="96" cy="108" r="3" fill="#f0abfc" opacity="0.8" />
        </svg>
      )}

      {/* 重撃・拳・斧・突撃：3D立体衝撃ドーム＋パース付き地面クラックリング＋飛散する破片 */}
      {kind === 'STRIKE' && (
        <svg viewBox="0 0 140 140" className="w-full h-full vfx-burst overflow-visible">
          <defs>
            <radialGradient id={`st_dome_${uid}`} cx="42%" cy="38%" r="58%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="38%" stopColor="#fef08a" stopOpacity="0.88" />
              <stop offset="72%" stopColor="#f97316" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#9a3412" stopOpacity="0" />
            </radialGradient>
            <filter id={`st_bloom_${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* 二重3D衝撃波楕円リング */}
          <ellipse
            cx="70"
            cy="78"
            rx="58"
            ry="24"
            transform="rotate(-14 70 78)"
            fill="none"
            stroke="#fb923c"
            strokeWidth="4.5"
            opacity="0.85"
          />
          <ellipse
            cx="70"
            cy="74"
            rx="42"
            ry="16"
            transform="rotate(18 70 74)"
            fill="none"
            stroke="#fef08a"
            strokeWidth="3"
            opacity="0.78"
          />
          {/* 立体衝撃球体 */}
          <g filter={`url(#st_bloom_${uid})`}>
            <circle cx="70" cy="70" r="44" fill={`url(#st_dome_${uid})`} />
            <ellipse cx="62" cy="60" rx="18" ry="14" fill="#ffffff" opacity="0.85" />
          </g>
          {/* 四方へ吹き飛ぶ立体破片＆閃光スジ */}
          <polygon points="18,44 36,52 28,60" fill="#fed7aa" />
          <polygon points="122,42 104,54 112,62" fill="#fef08a" />
          <polygon points="24,104 42,92 38,108" fill="#fb923c" />
          <polygon points="116,102 98,90 104,106" fill="#fed7aa" />
          <line x1="20" y1="24" x2="46" y2="48" stroke="#fef9c3" strokeWidth="3" strokeLinecap="round" />
          <line x1="120" y1="26" x2="94" y2="48" stroke="#fef9c3" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}

      {/* 回復・癒やし：3D地面魔法陣オーラ＋螺旋状に昇る翠金の光リボン＋浮遊光玉（＋記号は廃止！） */}
      {kind === 'HEAL' && (
        <svg viewBox="0 0 140 140" className="w-full h-full vfx-heal overflow-visible">
          <defs>
            <radialGradient id={`hl_base_${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#a7f3d0" stopOpacity="0.85" />
              <stop offset="60%" stopColor="#10b981" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#064e3b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`hl_rib_${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.1" />
              <stop offset="45%" stopColor="#6ee7b7" stopOpacity="0.95" />
              <stop offset="80%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.2" />
            </linearGradient>
            <filter id={`he_bloom_${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* 3Dパース足元癒やしオーラリング */}
          <ellipse cx="70" cy="108" rx="52" ry="15" fill={`url(#hl_base_${uid})`} stroke="#6ee7b7" strokeWidth="2.8" />
          <ellipse cx="70" cy="108" rx="34" ry="9" fill="none" stroke="#fef08a" strokeWidth="1.8" opacity="0.8" />
          {/* 立体的に巻き上がる二重螺旋の光リボン */}
          <g filter={`url(#he_bloom_${uid})`} fill="none" strokeLinecap="round">
            <path
              d="M32 106 C18 82, 114 78, 102 52 C92 32, 46 34, 58 14"
              stroke={`url(#hl_rib_${uid})`}
              strokeWidth="6.5"
            />
            <path
              d="M108 106 C122 82, 26 78, 38 52 C48 32, 94 34, 82 14"
              stroke="#a7f3d0"
              strokeWidth="4.2"
              opacity="0.85"
            />
          </g>
          {/* 立体発光オーブ粒子 */}
          <circle cx="42" cy="40" r="5" fill="#fef08a" opacity="0.95" />
          <circle cx="41" cy="39" r="2" fill="#ffffff" />
          <circle cx="98" cy="34" r="5.5" fill="#6ee7b7" opacity="0.95" />
          <circle cx="97" cy="33" r="2.2" fill="#ffffff" />
          <circle cx="70" cy="64" r="4" fill="#d1fae5" opacity="0.9" />
          <circle cx="106" cy="78" r="3.5" fill="#fef08a" opacity="0.88" />
          <circle cx="34" cy="76" r="3.5" fill="#6ee7b7" opacity="0.88" />
        </svg>
      )}

      {typeof damage === 'number' && damage > 0 && (
        <span
          className={`absolute -top-2 font-black tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)] vfx-dmg ${
            kind === 'HEAL'
              ? 'text-emerald-300 text-xs'
              : isCrit
              ? 'text-amber-300 text-sm scale-110'
              : kind === 'DARK'
              ? 'text-rose-300 text-xs'
              : 'text-white text-xs'
          }`}
        >
          {kind === 'HEAL' ? `+${damage}` : `-${damage}`}
        </span>
      )}
    </div>
  );
};
