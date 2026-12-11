import { useReducedMotion } from 'framer-motion';
import { BarChart3, Eye, Heart, HelpCircle, Search, SmilePlus, UserMinus } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, XAxis } from 'recharts';
import { fmt } from '../../../lib/format';
import { Counter } from '../../ui/Counter';
import { Reveal } from '../../ui/Reveal';
import { Label, Note, SlideFrame } from '../SlideFrame';
import { THEMES } from '../themes';
import { inPeriodPhrase, type SlideProps } from './IntroSlides';

export function FollowingSlide({ w }: SlideProps) {
  const f = w.following!;
  const reduce = useReducedMotion();
  const followers = f.followersListIsPartial ? f.insightsFollowers : f.followersCount;
  return (
    <SlideFrame theme={THEMES.following}>
      <Reveal i={0}><Label>Your following journey</Label></Reveal>
      <Reveal i={1}>
        <p className="mt-[2cqw] flex items-baseline gap-[3cqw]">
          <Counter value={f.newFollows} className="numeral text-[26cqw] text-white" />
        </p>
      </Reveal>
      <Reveal i={2}>
        <p className="headline mt-[1.6cqw] text-[7cqw] text-white">
          new accounts followed{w.period.id === 'all' ? '' : ` in ${w.period.label}`}.
        </p>
      </Reveal>

      {f.followsByMonth.length >= 3 && (
        <Reveal i={3}>
          <div className="mt-[3cqw] h-[22cqw]" role="img" aria-label={`Follows per month: ${f.followsByMonth.map((m) => `${m.label} ${m.count}`).join(', ')}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={f.followsByMonth} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <XAxis dataKey="label" axisLine={false} tickLine={false} interval={0} tick={{ fill: 'rgba(255,255,255,.55)', fontSize: 10 }} />
                <Bar dataKey="count" fill="rgba(255,255,255,.85)" radius={[6, 6, 2, 2]} isAnimationActive={!reduce} animationBegin={500} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Reveal>
      )}

      <div className="mt-auto grid grid-cols-3 gap-[2.4cqw]">
        {[
          { label: 'Following', value: f.followingCount },
          { label: f.followersListIsPartial ? 'Followers*' : 'Followers', value: followers },
          { label: 'Following per follower', value: f.ratio, ratio: true },
        ].map((t, i) => (
          <Reveal key={t.label} i={4 + i} className="glass rounded-[4.4cqw] p-[3.2cqw]">
            <p className="numeral text-[8cqw] text-white">{t.value === undefined ? '—' : t.ratio ? t.value.toFixed(1) : fmt(t.value)}</p>
            <p className="mt-[1.4cqw] text-[2.9cqw] leading-tight text-white/70">{t.label}</p>
          </Reveal>
        ))}
      </div>

      {f.recentlyUnfollowed.length > 0 && (
        <Reveal i={7}>
          <div className="mt-[3cqw] text-[3.3cqw] text-white/85">
            <p className="flex items-center gap-[1.6cqw] font-medium"><UserMinus className="h-[3.8cqw] w-[3.8cqw]" /> Recently unfollowed: {fmt(f.recentlyUnfollowed.length)}</p>
            <p className="mt-[1cqw] truncate text-white/65">{f.recentlyUnfollowed.slice(0, 4).map((u) => `@${u.username}`).join('  ')}</p>
          </div>
        </Reveal>
      )}
      {f.notFollowingBack && (
        <Reveal i={8}>
          <p className="mt-[2.4cqw] text-[3.3cqw] text-white/85">
            <b className="font-semibold text-white">{fmt(f.notFollowingBack.count)}</b> accounts you follow don’t follow you back.
          </p>
        </Reveal>
      )}
      <Note>
        {f.followersListIsPartial
          ? `*Your export’s followers list is incomplete, so this uses Instagram’s own follower count${f.insightsRange ? ` (insights for ${f.insightsRange})` : ''}. “Who doesn’t follow back” is skipped because it would be wrong.`
          : 'Counts come straight from your followers and following lists.'}
      </Note>
    </SlideFrame>
  );
}

export function StoriesSlide({ w }: SlideProps) {
  const s = w.stories!;
  const rows = [
    { icon: BarChart3, label: 'polls answered', value: s.pollsAnswered },
    { icon: Heart, label: 'stories liked', value: s.storyLikes },
    { icon: SmilePlus, label: 'emoji reactions', value: s.emojiReactions },
    { icon: HelpCircle, label: 'quizzes and questions', value: s.quizzesAnswered + s.questionsAnswered },
  ].filter((r) => r.value > 0);
  const hero = s.storiesPosted > 0
    ? { value: s.storiesPosted, text: 'stories posted' }
    : { value: rows[0]?.value ?? s.totalSearches, text: rows[0]?.label ?? 'searches' };
  return (
    <SlideFrame theme={THEMES.stories}>
      <Reveal i={0}><Label>{inPeriodPhrase(w)}, your stories</Label></Reveal>
      <Reveal i={1}><Counter value={hero.value} className="numeral mt-[2cqw] block text-[24cqw] text-white" /></Reveal>
      <Reveal i={2}><p className="headline mt-[1.6cqw] text-[8cqw] text-white">{hero.text}.</p></Reveal>

      <ul className="mt-[4cqw] grid grid-cols-2 gap-[2cqw]">
        {rows.map((r, i) => (
          <Reveal as="li" i={3 + i} key={r.label} className="glass rounded-[4.4cqw] px-[3.4cqw] py-[3cqw]">
            <p className="flex items-center justify-between"><span className="numeral text-[8cqw] text-white">{fmt(r.value)}</span><r.icon className="h-[4.4cqw] w-[4.4cqw] text-white/70" /></p>
            <p className="mt-[1cqw] text-[3cqw] text-white/70">{r.label}</p>
          </Reveal>
        ))}
      </ul>

      {s.storiesViewed > 0 && (
        <Reveal i={7}>
          <p className="mt-[3cqw] flex items-start gap-[2cqw] text-[3.3cqw] leading-snug text-white/85">
            <Eye className="mt-[0.4cqw] h-[3.8cqw] w-[3.8cqw] shrink-0" />
            <span>You watched {fmt(s.storiesViewed)} stories{s.viewedWindowDays ? ` in just the last ${s.viewedWindowDays} days Instagram kept` : ''}.</span>
          </p>
        </Reveal>
      )}

      {(s.topSearchedProfiles.length > 0 || s.recentSearchTerms.length > 0) && (
        <Reveal i={8} className="mt-auto pt-[3cqw]">
          <p className="flex items-center gap-[1.6cqw] text-[3.4cqw] font-medium text-white/75">
            <Search className="h-[3.6cqw] w-[3.6cqw]" />
            {s.topSearchedProfiles.some((p) => p.count > 1) ? 'Profiles you searched most' : 'You searched for'}
          </p>
          <div className="mt-[1.6cqw] flex flex-wrap gap-[1.6cqw]">
            {s.topSearchedProfiles.slice(0, s.recentSearchTerms.length ? 3 : 5).map((p) => (
              <span key={p.label} className="rounded-full px-[3cqw] py-[1.3cqw] text-[3.1cqw] text-white" style={{ background: 'rgba(255,255,255,.13)' }}>
                @{p.label}{p.count > 1 && <span className="text-white/60"> {p.count}×</span>}
              </span>
            ))}
            {s.recentSearchTerms.slice(0, s.topSearchedProfiles.length ? 2 : 4).map((t) => (
              <span key={t} className="rounded-full px-[3cqw] py-[1.3cqw] text-[3.1cqw] text-white/85" style={{ background: 'rgba(255,255,255,.07)' }}>“{t}”</span>
            ))}
          </div>
        </Reveal>
      )}
      <Note>Viewing a story isn’t counted as interacting with someone. Instagram only keeps a short, recent window of story views and searches.</Note>
    </SlideFrame>
  );
}
