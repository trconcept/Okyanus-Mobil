import { useMemo, useState } from 'react';
import {
  formatTurkishDateLabel,
  isQuestClaimable,
  type ClaimQuestResult,
  type QuestCategory,
  type QuestEntry,
  type QuestLogState,
} from '../game/quests';
import { getSharkSkin, type SharkProfile } from '../game/skins';
import { GameFrame, type CaptainNavMeta } from './GameFrame';

interface QuestLogModalProps {
  questLog: QuestLogState;
  profile: SharkProfile;
  nav?: CaptainNavMeta;
  onClaimQuest: (questId: string) => ClaimQuestResult;
  onOpenCustomizer: () => void;
  onClose: () => void;
}

export function QuestLogModal({
  questLog,
  profile,
  nav,
  onClaimQuest,
  onOpenCustomizer,
  onClose,
}: QuestLogModalProps) {
  const [tab, setTab] = useState<QuestCategory>('daily');
  const [lastClaimBanner, setLastClaimBanner] = useState<{
    title: string;
    pearls: number;
    skinName: string | null;
  } | null>(null);

  const dailyClaimable = useMemo(
    () => questLog.dailyMissions.filter(isQuestClaimable).length,
    [questLog.dailyMissions]
  );
  const expeditionClaimable = useMemo(
    () => questLog.expeditionQuests.filter(isQuestClaimable).length,
    [questLog.expeditionQuests]
  );

  const activeList: QuestEntry[] =
    tab === 'daily' ? questLog.dailyMissions : questLog.expeditionQuests;

  const completedDailyCount = questLog.dailyMissions.filter((q) => q.claimed).length;
  const completedExpeditionCount = questLog.expeditionQuests.filter((q) => q.claimed).length;

  const handleClaim = (questId: string) => {
    const res = onClaimQuest(questId);
    if (!res.claimedQuest) return;
    const unlockedSkinName = res.unlockedSkinId ? getSharkSkin(res.unlockedSkinId).name : null;
    setLastClaimBanner({
      title: res.claimedQuest.title,
      pearls: res.pearlsAwarded,
      skinName: unlockedSkinName,
    });
  };

  return (
    <GameFrame
      activePanel="quests"
      title="Seyir Defteri & Görevler"
      titleId="quest-log-title"
      testId="quest-log-modal"
      shortcutKey="Q"
      maxWidthClass="max-w-4xl"
      nav={nav}
      onClose={onClose}
      subtitle={
        <>
          <span>{formatTurkishDateLabel(questLog.dailyDateKey)}</span>
          <span aria-hidden="true">·</span>
          <span>
            İnci Kasası{' '}
            <strong
              data-testid="quest-pearl-total"
              className="font-mono-num font-semibold text-[#f3d997]"
            >
              {profile.totalPearls.toLocaleString('tr-TR')}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Termal Baca{' '}
            <strong className="font-mono-num font-semibold text-[#8fe3e8]">
              {profile.thermalVentsEntered}
            </strong>
          </span>
        </>
      }
      headerRight={
        <div role="tablist" aria-label="Görev kategorileri" className="flex items-center gap-1.5">
          <button
            type="button"
            role="tab"
            data-testid="quest-tab-daily"
            aria-selected={tab === 'daily'}
            onClick={() => setTab('daily')}
            className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              tab === 'daily' ? 'game-btn-gold' : 'game-btn-hull'
            }`}
          >
            <span>Günlük</span>
            <span className="font-mono-num ml-1.5 text-[11px] opacity-85">
              {dailyClaimable > 0
                ? `(${dailyClaimable}!)`
                : `${completedDailyCount}/${questLog.dailyMissions.length}`}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            data-testid="quest-tab-expedition"
            aria-selected={tab === 'expedition'}
            onClick={() => setTab('expedition')}
            className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              tab === 'expedition' ? 'game-btn-aqua' : 'game-btn-hull'
            }`}
          >
            <span>Keşif</span>
            <span className="font-mono-num ml-1.5 text-[11px] opacity-85">
              {expeditionClaimable > 0
                ? `(${expeditionClaimable}!)`
                : `${completedExpeditionCount}/${questLog.expeditionQuests.length}`}
            </span>
          </button>
        </div>
      }
      footer={
        <>
          <span>Günlük görevler her gün yenilenir; keşif görevleri nadir köpekbalığı kostümlerini açar.</span>
          <span className="hidden text-[11px] text-[#78afc0] sm:inline">Esc / Q: Kapat</span>
        </>
      }
    >
      {/* Reward Claim Banner */}
      {lastClaimBanner && (
        <div
          data-testid="quest-claim-feedback"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f3d997]/35 bg-[#0c3552] px-5 py-2.5 text-xs text-[#fbf6e9]"
        >
          <div>
            <span className="font-extrabold text-[#f7df99]">Ödül Alındı</span>
            <span aria-hidden="true"> · </span>
            <span>{lastClaimBanner.title}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono-num font-bold text-[#9ef5ff]">
              +{lastClaimBanner.pearls} İnci
            </span>
            {lastClaimBanner.skinName && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-bold text-[#f7df99]">
                  Yeni Kostüm: {lastClaimBanner.skinName}
                </span>
              </>
            )}
          </div>
          {lastClaimBanner.skinName && (
            <button
              type="button"
              data-testid="quest-open-customizer-btn"
              onClick={onOpenCustomizer}
              className="game-btn-gold min-h-[34px] rounded-md px-3.5 py-1 text-xs font-extrabold whitespace-nowrap cursor-pointer"
            >
              Kostümlerde Gör
            </button>
          )}
        </div>
      )}

      {/* Tactile Mission Log Rows */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4 sm:p-5">
        {activeList.map((quest) => {
          const claimable = isQuestClaimable(quest);
          const ratio = Math.max(0, Math.min(1, quest.progress / Math.max(1, quest.target)));
          const rewardSkin = quest.rewardSkinId ? getSharkSkin(quest.rewardSkinId) : null;

          return (
            <div
              key={quest.id}
              data-testid={`quest-row-${quest.id}`}
              className={`flex flex-col justify-between gap-3 rounded-lg p-4 sm:flex-row sm:items-center ${
                claimable
                  ? 'game-slot-selected'
                  : quest.claimed
                    ? 'game-hull-well opacity-75'
                    : 'game-hull-well'
              }`}
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#fbf6e9]">
                    {quest.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#b9dce6]">
                    {quest.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9ecdd9]">
                  <span className="font-mono-num font-bold text-[#9ef5ff]">
                    +{quest.pearlBonus} İnci Bonusu
                  </span>
                  {rewardSkin && (
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#f7df99]">
                      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                        {rewardSkin.palette.swatches.map((hex, i) => (
                          <span
                            key={i}
                            className="h-2.5 w-2.5 rounded-[2px] border border-white/25"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      <span>{rewardSkin.name} Kostümü</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-0.5">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-sm border border-[#8bd8e0]/20 bg-[#031321]">
                    <div
                      className="h-full origin-left transition-transform duration-200"
                      style={{
                        transform: `scaleX(${Math.max(ratio > 0 ? 0.03 : 0, ratio)})`,
                        backgroundColor: quest.claimed
                          ? '#59b8a8'
                          : claimable
                            ? '#f7df99'
                            : '#5fd4de',
                      }}
                    />
                  </div>
                  <span className="font-mono-num text-xs font-bold text-[#d6edf2] whitespace-nowrap">
                    {quest.progress.toLocaleString('tr-TR')} / {quest.target.toLocaleString('tr-TR')}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-end sm:min-w-[138px]">
                {claimable ? (
                  <button
                    type="button"
                    data-testid={`claim-quest-${quest.id}`}
                    onClick={() => handleClaim(quest.id)}
                    className="game-btn-gold min-h-[42px] w-full rounded-md px-4 py-2 text-xs font-extrabold whitespace-nowrap sm:w-auto cursor-pointer"
                  >
                    Ödülü Al
                  </button>
                ) : quest.claimed ? (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#7fd8c6] whitespace-nowrap">
                      <svg
                        viewBox="0 0 20 20"
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M4.5 10.5l3.5 3.5 7.5-8" />
                      </svg>
                      <span>Alındı</span>
                    </span>
                    {rewardSkin && (
                      <button
                        type="button"
                        onClick={onOpenCustomizer}
                        className="game-btn-hull min-h-[34px] rounded-md px-3 py-1 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                      >
                        Kuşan
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="font-mono-num rounded-sm border border-[#8bd8e0]/18 bg-[#031423] px-2.5 py-1 text-xs font-bold text-[#89bac8] whitespace-nowrap">
                    %{Math.round(ratio * 100)}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </GameFrame>
  );
}
