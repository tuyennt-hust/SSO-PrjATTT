/**
 * HUST SSO Lab — Design Tokens
 * Direction: Waseda × Keio × HUST Institutional Academic Light-Mode Workspace
 * Grounded in UI/UX Pro Max research (Minimalism & Swiss Style + Vietnamese Friendly / Academic typography)
 */

export const designTokens = {
  color: {
    brand: {
      crimson: '#8F1D2C',
      crimsonHover: '#751522',
      crimsonActive: '#5C101A',
      crimsonSoft: '#FDF2F3',
      crimsonBorder: '#E5B8BF',
      navy: '#1E3A5F',
      navyHover: '#162C49',
      navyActive: '#0F1F35',
      navySoft: '#EEF3F9',
      navyBorder: '#BCCCE0',
      gold: '#8A5A00',
      goldSoft: '#FEF9EC',
      goldBorder: '#E6CF96',
    },
    surface: {
      canvas: '#FAF9F6',
      subtle: '#F3F1EC',
      elevated: '#FFFFFF',
      interactiveHover: '#F5F3EE',
      interactiveActive: '#EBE8E0',
      backdrop: 'rgba(17, 24, 39, 0.45)',
    },
    text: {
      primary: '#161B22',
      secondary: '#424A54',
      muted: '#59636E',
      inverse: '#FFFFFF',
      link: '#1E3A5F',
      linkHover: '#8F1D2C',
    },
    border: {
      subtle: '#E3DFD6',
      default: '#CFCAC0',
      strong: '#9E978B',
    },
    semantic: {
      success: {
        fg: '#14532D',
        bg: '#EEF7F1',
        border: '#B8DEC6',
        solid: '#166534',
      },
      warning: {
        fg: '#7C4A03',
        bg: '#FEF7E6',
        border: '#E9CE8B',
        solid: '#B45309',
      },
      error: {
        fg: '#8C1D25',
        bg: '#FDF0F1',
        border: '#E8B8BC',
        solid: '#B91C1C',
      },
      info: {
        fg: '#1E3A5F',
        bg: '#EEF3F9',
        border: '#BCCCE0',
        solid: '#1D4ED8',
      },
    },
    authSession: {
      active: {
        fg: '#14532D',
        bg: '#EEF7F1',
        border: '#B8DEC6',
      },
      inactive: {
        fg: '#424A54',
        bg: '#F3F1EC',
        border: '#CFCAC0',
      },
      unknown: {
        fg: '#7C4A03',
        bg: '#FEF7E6',
        border: '#E9CE8B',
      },
      expired: {
        fg: '#8C1D25',
        bg: '#FDF0F1',
        border: '#E8B8BC',
      },
    },
  },
  typography: {
    fontFamily: {
      sans: '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      display: '"Newsreader", Georgia, "Times New Roman", serif',
      mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    },
    fontSize: {
      xs: '0.75rem',
      sm: '0.875rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      '2xl': '1.5rem',
      '3xl': '1.875rem',
    },
    fontWeight: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
    lineHeight: {
      tight: 1.25,
      snug: 1.375,
      normal: 1.5,
      relaxed: 1.625,
    },
  },
  spacing: {
    '1': '0.25rem',
    '2': '0.5rem',
    '3': '0.75rem',
    '4': '1rem',
    '5': '1.25rem',
    '6': '1.5rem',
    '8': '2rem',
    '10': '2.5rem',
    '12': '3rem',
  },
  radii: {
    none: '0px',
    sm: '4px',
    md: '6px',
    lg: '8px',
    xl: '12px',
    pill: '9999px',
  },
  shadows: {
    none: 'none',
    sm: '0 1px 2px rgba(22, 27, 34, 0.06)',
    md: '0 4px 12px rgba(22, 27, 34, 0.08)',
    lg: '0 12px 28px rgba(22, 27, 34, 0.14)',
  },
  breakpoints: {
    sm: '390px',
    md: '768px',
    lg: '1024px',
    xl: '1440px',
  },
  focusRing: {
    color: '#1E3A5F',
    width: '2px',
    offset: '2px',
  },
  motion: {
    durationFast: '150ms',
    durationBase: '200ms',
    durationSlow: '280ms',
    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  },
  zIndex: {
    base: 0,
    sticky: 20,
    drawer: 40,
    modal: 60,
    toast: 80,
  },
} as const;

export type DesignTokens = typeof designTokens;
