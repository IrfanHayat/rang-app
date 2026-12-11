import { createContext, createElement, useContext, type ReactNode } from 'react';

export const light = {
  cream: '#F3EEE4',
  card: '#FFFCF8',
  ink: '#1B1714',
  muted: '#8C837A',
  faint: '#B3AAA0',
  line: '#E5DCD0',
  teal: '#14C4B4',
  tealDark: '#0EAA9C',
  tealSoft: '#E5F7F4',
  white: '#FFFFFF',
  gold: '#F5B423',
  heart: '#F23B5C',
  danger: '#E11D48',
  orange: '#F5A524',
  splash: '#071F24',
  input: '#FFFCF8',
  chip: '#FFFCF8',
  bar: 'rgba(255,252,248,0.96)',
};

export const dark: typeof light = {
  cream: '#121416',
  card: '#1C2024',
  ink: '#F4F0E8',
  muted: '#A39C94',
  faint: '#7E776F',
  line: '#2C3136',
  teal: '#14C4B4',
  tealDark: '#0EAA9C',
  tealSoft: '#14332F',
  white: '#F4F0E8',
  gold: '#F5B423',
  heart: '#F23B5C',
  danger: '#FB7185',
  orange: '#F5A524',
  splash: '#071F24',
  input: '#1C2024',
  chip: '#23282D',
  bar: 'rgba(18,20,22,0.94)',
};

export type Palette = typeof light;

const ThemeContext = createContext<Palette>(light);

export function ThemeProvider({ darkMode, children }: { darkMode: boolean; children: ReactNode }) {
  return createElement(ThemeContext.Provider, { value: darkMode ? dark : light }, children);
}

export function useTheme() {
  return useContext(ThemeContext);
}
