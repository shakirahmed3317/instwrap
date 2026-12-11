/** Each slide gets its own light. Colours stay inside the brand family; composition changes. */
export interface SlideTheme {
  base: string;
  glows: { color: string; x: string; y: string; size: string }[];
  accent: string;
  /** Used behind the card on desktop, blurred. */
  ambient: string;
}

const T = (base: string, accent: string, glows: SlideTheme['glows']): SlideTheme => ({
  base, accent, glows, ambient: glows.map((g) => g.color).slice(0, 3).join(', '),
});

export const THEMES = {
  intro: T('#12081F', '#FF3D8B', [
    { color: '#8B5CF6', x: '20%', y: '18%', size: '95%' },
    { color: '#FF3D8B', x: '90%', y: '62%', size: '85%' },
    { color: '#FF8A3D', x: '15%', y: '105%', size: '80%' },
  ]),
  personality: T('#0C0A24', '#8B5CF6', [
    { color: '#3D7BFF', x: '85%', y: '8%', size: '80%' },
    { color: '#8B5CF6', x: '5%', y: '55%', size: '90%' },
    { color: '#FF3D8B', x: '80%', y: '110%', size: '70%' },
  ]),
  totals: T('#1A0712', '#FF8A3D', [
    { color: '#FF8A3D', x: '95%', y: '0%', size: '85%' },
    { color: '#FF3D8B', x: '0%', y: '70%', size: '85%' },
  ]),
  social: T('#16071C', '#FF3D8B', [
    { color: '#FF3D8B', x: '10%', y: '10%', size: '80%' },
    { color: '#8B5CF6', x: '100%', y: '85%', size: '90%' },
  ]),
  messaging: T('#060B22', '#3D7BFF', [
    { color: '#3D7BFF', x: '0%', y: '0%', size: '90%' },
    { color: '#8B5CF6', x: '100%', y: '60%', size: '75%' },
    { color: '#22D3EE', x: '20%', y: '110%', size: '60%' },
  ]),
  habits: T('#05040E', '#8B5CF6', [
    { color: '#312E81', x: '50%', y: '0%', size: '110%' },
    { color: '#8B5CF6', x: '100%', y: '100%', size: '70%' },
  ]),
  emoji: T('#1C0A06', '#FFB35C', [
    { color: '#FFB35C', x: '85%', y: '15%', size: '85%' },
    { color: '#FF3D8B', x: '5%', y: '90%', size: '90%' },
  ]),
  following: T('#0A0B1F', '#3D7BFF', [
    { color: '#8B5CF6', x: '100%', y: '0%', size: '85%' },
    { color: '#3D7BFF', x: '0%', y: '100%', size: '90%' },
  ]),
  stories: T('#1A0716', '#FF3D8B', [
    { color: '#FF3D8B', x: '50%', y: '-5%', size: '95%' },
    { color: '#FF8A3D', x: '100%', y: '100%', size: '75%' },
    { color: '#8B5CF6', x: '0%', y: '80%', size: '60%' },
  ]),
  timeline: T('#080A1C', '#22D3EE', [
    { color: '#3D7BFF', x: '0%', y: '20%', size: '85%' },
    { color: '#FF3D8B', x: '100%', y: '100%', size: '80%' },
  ]),
  recap: T('#10061C', '#FF3D8B', [
    { color: '#FF8A3D', x: '0%', y: '0%', size: '80%' },
    { color: '#FF3D8B', x: '100%', y: '35%', size: '80%' },
    { color: '#8B5CF6', x: '20%', y: '80%', size: '85%' },
    { color: '#3D7BFF', x: '100%', y: '110%', size: '60%' },
  ]),
} satisfies Record<string, SlideTheme>;

export type ThemeId = keyof typeof THEMES;
