// Colour roles shared by all screens (Material 3 naming), matching the web app's palette.
export interface ThemeType {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  tertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  /** KL grade 0-4 colours, healthy to severe */
  grades: [string, string, string, string, string];
}

export const LIGHT_THEME: ThemeType = {
  primary: '#1E56A0',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D6E4FF',
  onPrimaryContainer: '#092652',
  secondary: '#4C6380',
  secondaryContainer: '#DCE6F4',
  onSecondaryContainer: '#17273D',
  tertiary: '#00766E',
  tertiaryContainer: '#C4EFE8',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',
  background: '#F6F8FC',
  onBackground: '#171C24',
  surface: '#F6F8FC',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F0F3F9',
  surfaceContainer: '#E9EDF5',
  surfaceContainerHigh: '#E2E7F0',
  surfaceContainerHighest: '#DAE0EB',
  onSurface: '#171C24',
  onSurfaceVariant: '#434A57',
  outline: '#737A88',
  outlineVariant: '#C4CAD6',
  grades: ['#10B981', '#84CC16', '#EAB308', '#F97316', '#EF4444'],
};

export const DARK_THEME: ThemeType = {
  primary: '#A8C7FA',
  onPrimary: '#082046',
  primaryContainer: '#123F7D',
  onPrimaryContainer: '#D6E4FF',
  secondary: '#B6C7DE',
  secondaryContainer: '#34465E',
  onSecondaryContainer: '#DCE6F4',
  tertiary: '#78D6CA',
  tertiaryContainer: '#00504A',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  background: '#0F131A',
  onBackground: '#E1E5ED',
  surface: '#0F131A',
  surfaceContainerLowest: '#0A0E14',
  surfaceContainerLow: '#171C24',
  surfaceContainer: '#1C212A',
  surfaceContainerHigh: '#262B35',
  surfaceContainerHighest: '#313640',
  onSurface: '#E1E5ED',
  onSurfaceVariant: '#C2C7D2',
  outline: '#8C929F',
  outlineVariant: '#424854',
  grades: ['#34D399', '#A3E635', '#FACC15', '#FB923C', '#F87171'],
};
