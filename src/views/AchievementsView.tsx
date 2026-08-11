import React, { useState, useEffect } from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { TabType, Achievement } from '../types';
import { apiService } from '../services/apiService';

interface AchievementsViewProps {
  onSelectTab: (tab: TabType) => void;
  streakCount: number;
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({ onSelectTab, streakCount }) => {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [redeemed, setRedeemed] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadAchievements();
  }, []);

  const loadAchievements = async () => {
    setLoading(true);
    try {
      const res = await apiService.fetchAchievements();
      const formatted = (res.achievements || []).map(a => ({
        id: a.id || a._id || 'ach_1',
        title: a.title || a.key || 'Achievement',
        description: a.description || '',
        icon: a.icon || 'emoji_events',
        unlocked: a.unlocked || a.isUnlocked || false,
        progress: a.progress || 0,
        maxProgress: a.maxProgress || 1,
        rewardPoints: a.rewardPoints || 0,
      }));
      setAchievements(formatted);

      const offersRes = await apiService.fetchSupplementOffers().catch(() => []);
      setOffers(offersRes || []);

      const statsRes = await apiService.fetchAchievementStats().catch(() => null);
      if (statsRes) setStats(statsRes);
    } catch (err) {
      console.error('Failed to load achievements:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async (key: string) => {
    try {
      await apiService.claimAchievementReward(key);
      setRedeemed([...redeemed, key]);
    } catch (err) {
      console.error('Failed to claim reward:', err);
    }
  };

  const unlockedAchievements = achievements.filter(a => a.unlocked);
  const nextMilestone = achievements.find(a => !a.unlocked);

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300 max-w-4xl mx-auto">
      {/* Title Header */}
      <div>
        <h2 className="text-2xl md:text-3xl font-black text-on-surface">Achievements</h2>
        <p className="font-accent-quote text-accent-quote text-primary text-xl mt-0.5" style={{ fontFamily: "'Caveat', cursive" }}>
          Fuel Your Progress
        </p>
      </div>

      {stats && (
        <div className="neo-concave rounded-xl p-3 flex gap-2 text-center text-xs">
          <div className="flex-1">
            <span className="font-bold text-on-surface">{stats.unlockedAchievements || 0}</span>
            <span className="text-on-surface-variant block text-[10px]">Unlocked</span>
          </div>
          <div className="flex-1">
            <span className="font-bold text-on-surface">{stats.totalRewardPointsEarned || 0}</span>
            <span className="text-on-surface-variant block text-[10px]">Points</span>
          </div>
          <div className="flex-1">
            <span className="font-bold text-on-surface">{streakCount}</span>
            <span className="text-on-surface-variant block text-[10px]">Streak Days</span>
          </div>
        </div>
      )}

      {/* Next Milestone Card */}
      {nextMilestone && (
        <section className="neo-convex rounded-3xl p-6 space-y-3">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-on-surface uppercase tracking-wider">Next Milestone</span>
            <span className="text-primary bg-primary-container/20 px-2.5 py-1 rounded-full text-[10px] uppercase font-extrabold">
              {nextMilestone.title}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="h-4 neo-concave rounded-full overflow-hidden p-0.5">
              <div
                className="bg-primary h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (nextMilestone.progress / nextMilestone.maxProgress) * 100)}%` }}
              ></div>
            </div>
            <p className="text-xs text-on-surface-variant text-center font-medium pt-1">
              {nextMilestone.maxProgress - nextMilestone.progress} more to unlock.
            </p>
          </div>
        </section>
      )}

      {/* Available Rewards Section */}
      <section className="space-y-4">
        <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider px-1">Available Rewards</h3>

        {loading ? (
          <div className="py-8 text-center text-xs text-on-surface-variant font-bold animate-pulse">
            Loading achievements...
          </div>
        ) : unlockedAchievements.length === 0 ? (
          <div className="py-8 text-center text-xs text-on-surface-variant font-bold neo-concave rounded-2xl p-4">
            No achievements unlocked yet. Start logging workouts and steps!
          </div>
        ) : (
          unlockedAchievements.slice(0, 5).map((a, idx) => (
            <div
              key={a.id || idx}
              className="neo-convex rounded-3xl p-6 space-y-3 relative overflow-hidden"
            >
              <div className="flex justify-between items-start">
                <div className="w-12 h-12 rounded-2xl neo-concave flex items-center justify-center text-primary">
                  <MaterialSymbol icon={a.icon as any} className="text-2xl" />
                </div>
                <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                  🏆 UNLOCKED
                </span>
              </div>

              <div>
                <h4 className="text-lg font-black text-on-surface">{a.title}</h4>
                <p className="text-xs text-on-surface-variant mt-1">
                  {a.description || `Progress: ${a.progress}/${a.maxProgress}`}
                </p>
              </div>

              <button
                onClick={() => {
                  if (a.rewardPoints > 0) {
                    handleRedeem(a.id || a.key || String(idx));
                  }
                }}
                disabled={a.rewardPoints > 0 && redeemed.includes(a.id || a.key || String(idx))}
                className="w-full py-3.5 neo-button-primary rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-60"
              >
                {a.rewardPoints > 0 && redeemed.includes(a.id || a.key || String(idx))
                  ? 'Offer Redeemed!'
                  : `Redeem (${a.rewardPoints} pts)`}
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  );
};

export default AchievementsView;
