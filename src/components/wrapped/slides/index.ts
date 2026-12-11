import type { ComponentType } from 'react';
import { BarChart3, CalendarClock, Clock, Gift, Heart, MessagesSquare, Smile, Sparkles, UserPlus, Users, Zap } from 'lucide-react';
import type { WrappedData } from '../../../types/wrapped';
import type { ThemeId } from '../themes';
import { IntroSlide, PersonalitySlide, TotalsSlide, type SlideProps } from './IntroSlides';
import { MessagingSlide, SocialSlide } from './PeopleSlides';
import { EmojiSlide, HabitsSlide } from './HabitSlides';
import { FollowingSlide, StoriesSlide } from './NetworkSlides';
import { TimelineSlide } from './ClosingSlides';

export interface SlideDef {
  id: string;
  title: string;
  theme: ThemeId;
  icon: typeof Heart;
  Component?: ComponentType<SlideProps>;
}

/** Only slides with enough real data are included. The recap is rendered by the player. */
export function buildSlides(w: WrappedData): SlideDef[] {
  const s: (SlideDef | false)[] = [
    { id: 'intro', title: 'Introduction', theme: 'intro', icon: Sparkles, Component: IntroSlide },
    w.totals.interactions > 0 && { id: 'personality', title: 'Your personality', theme: 'personality', icon: Zap, Component: PersonalitySlide },
    w.totals.interactions > 0 && { id: 'totals', title: 'Your year in actions', theme: 'totals', icon: Heart, Component: TotalsSlide },
    (!!w.messaging || w.topAccounts.length > 0) && { id: 'social', title: 'Your social circle', theme: 'social', icon: Users, Component: SocialSlide },
    !!w.messaging && { id: 'messaging', title: 'Messaging', theme: 'messaging', icon: MessagesSquare, Component: MessagingSlide },
    !!w.habits && { id: 'habits', title: 'Digital habits', theme: 'habits', icon: Clock, Component: HabitsSlide },
    !!w.language && { id: 'emoji', title: 'Emoji personality', theme: 'emoji', icon: Smile, Component: EmojiSlide },
    !!w.following && (w.following.followingCount !== undefined || w.following.newFollows > 0) && { id: 'following', title: 'Following journey', theme: 'following', icon: UserPlus, Component: FollowingSlide },
    !!w.stories && { id: 'stories', title: 'Stories and searches', theme: 'stories', icon: BarChart3, Component: StoriesSlide },
    !!w.timeline && { id: 'timeline', title: 'Your timeline', theme: 'timeline', icon: CalendarClock, Component: TimelineSlide },
    { id: 'recap', title: 'Your recap', theme: 'recap', icon: Gift },
  ];
  return s.filter((x): x is SlideDef => !!x);
}
