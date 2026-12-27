import { useState } from 'react';
import { Heart, Award, Trophy, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { COMMUNITY_CHALLENGES } from '../data/challenges';
import { CommunityPost } from '../types';

export function CommunityPage() {
  const {
    profile,
    workouts,
    martialMap,
    skincareLogs,
    communityPosts,
    leaderboard,
    challenges,
    createCommunityPost,
    likeCommunityPost,
    saveChallengeProgress,
    syncLeaderboardEntry,
    setActivePage,
  } = useApp();

  const [postText, setPostText] = useState('');
  const [category, setCategory] = useState<CommunityPost['category']>('workout');
  const [posting, setPosting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postText.trim()) return;
    setPosting(true);
    try {
      await createCommunityPost(postText, category);
      setPostText('');
    } finally {
      setPosting(false);
    }
  };

  const martialSessions = Object.values(martialMap).reduce((s, m) => s + (m.sessionsCount || 0), 0);
  const badges = [
    { name: 'First Session', earned: workouts.length >= 1, hint: 'Log 1 workout' },
    { name: 'Consistent Lifter', earned: workouts.length >= 5, hint: 'Log 5 workouts' },
    { name: 'Dojo Initiate', earned: martialSessions >= 1, hint: 'Log 1 martial arts session' },
    { name: 'Care Routine', earned: skincareLogs.length >= 3, hint: 'Log 3 skincare routines' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Crew Community & Challenges
          </h1>
          <p className="text-sm text-zinc-400">
            Share milestones, join fitness challenges, and track opt-in crew leaderboards
          </p>
        </div>
        <button
          onClick={() => void syncLeaderboardEntry()}
          className="px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/20 cursor-pointer whitespace-nowrap"
        >
          {profile?.shareOnLeaderboard ? 'Sync My Leaderboard Score' : 'Leaderboard Opt-Out Active'}
        </button>
      </div>

      {/* Privacy Banner */}
      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          Private measurements, emails, calories, and JARVIS chats are never posted publicly.
        </span>
        <button
          onClick={() => setActivePage('profile')}
          className="text-emerald-400 hover:underline font-medium cursor-pointer"
        >
          Privacy Settings
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Feed & Composer */}
        <div className="lg:col-span-7 space-y-5">
          <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-display text-base font-semibold text-white">Share an Update</h2>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CommunityPost['category'])}
                className="rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-1.5 text-xs text-white"
              >
                <option value="workout">Workout</option>
                <option value="martial_arts">Martial Arts</option>
                <option value="nutrition">Nutrition</option>
                <option value="recovery">Recovery</option>
                <option value="skincare">Skincare</option>
                <option value="milestone">Milestone</option>
              </select>
            </div>
            <textarea
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              placeholder="Share a workout PR, martial arts drill, or consistency win (avoid posting sensitive health details)."
              rows={3}
              className="w-full rounded-xl bg-black/50 border border-emerald-500/20 p-3.5 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-emerald-400 resize-none"
            />
            <button
              type="submit"
              disabled={posting || !postText.trim()}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
            >
              {posting ? 'Posting...' : 'Post to Crew'}
            </button>
          </form>

          <div className="space-y-3">
            {communityPosts.length === 0 ? (
              <div className="glass-panel rounded-2xl p-8 text-center text-sm text-zinc-400">
                No updates yet. Be the first to post a milestone.
              </div>
            ) : (
              communityPosts.map((post) => (
                <div key={post.id} className="glass-panel rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center justify-center">
                        {post.authorInitial}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">{post.authorName}</p>
                        <p className="text-xs text-zinc-500 capitalize">{post.category.replace('_', ' ')}</p>
                      </div>
                    </div>
                    {post.id && (
                      <button
                        onClick={() => void likeCommunityPost(post.id!)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-emerald-500/20 text-xs text-zinc-300 hover:text-emerald-300 hover:border-emerald-400/40 cursor-pointer tabular-nums"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        {post.likesCount}
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">{post.text}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Rail: Leaderboard, Badges, Challenges */}
        <div className="lg:col-span-5 space-y-5">
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display text-base font-semibold text-white">Opt-In Leaderboard</h2>
            </div>
            {leaderboard.length === 0 ? (
              <p className="text-xs text-zinc-400">
                No members have opted in yet. Enable leaderboard sharing in Profile & Settings to join.
              </p>
            ) : (
              <div className="divide-y divide-emerald-500/10">
                {leaderboard.map((entry, idx) => (
                  <div key={entry.uid} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-xs text-zinc-500 w-5 tabular-nums">#{idx + 1}</span>
                      <span className="text-white truncate">{entry.displayName}</span>
                    </div>
                    <span className="font-mono text-xs text-emerald-400 tabular-nums shrink-0">
                      {entry.points} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display text-base font-semibold text-white">Your Achievement Badges</h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {badges.map((b) => (
                <div
                  key={b.name}
                  className={`rounded-xl p-3 border text-xs ${
                    b.earned
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                      : 'bg-black/35 border-zinc-800 text-zinc-500'
                  }`}
                >
                  <p className="font-semibold">{b.name}</p>
                  <p className="text-[11px] opacity-80">{b.earned ? 'Unlocked' : b.hint}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-white">Active Challenges</h2>
            <div className="space-y-3">
              {COMMUNITY_CHALLENGES.map((ch) => {
                const uc = challenges[ch.id];
                const prog = uc?.progress ?? 0;
                const pct = Math.min(100, Math.round((prog / ch.target) * 100));
                return (
                  <div key={ch.id} className="rounded-xl bg-black/40 border border-emerald-500/12 p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">{ch.title}</p>
                        <p className="text-xs text-zinc-400">{ch.description}</p>
                      </div>
                      <span className="font-mono text-xs text-emerald-400 tabular-nums shrink-0">
                        {prog}/{ch.target}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <button
                      onClick={() => void saveChallengeProgress(ch.id, ch.title, prog + 1, ch.target)}
                      disabled={uc?.completed}
                      className="text-xs font-medium text-emerald-400 hover:text-emerald-300 disabled:text-zinc-500 cursor-pointer"
                    >
                      {uc?.completed ? 'Completed' : uc ? `+1 ${ch.unit}` : 'Join & Log +1'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
