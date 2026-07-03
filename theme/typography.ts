// Duas famílias, papéis claros:
// Newsreader (serif) — títulos, saudações, números-chave.
// Hanken Grotesk (sans) — corpo, labels, navegação, dados.
export const typography = {
  fontFamily: {
    sans: 'HankenGrotesk_400Regular',
    medium: 'HankenGrotesk_500Medium',
    semi: 'HankenGrotesk_600SemiBold',
    bold: 'HankenGrotesk_700Bold',
    serif: 'Newsreader_400Regular',
    serifMedium: 'Newsreader_500Medium',
  },
  size: {
    xs: 11,
    sm: 13,
    base: 15,
    lg: 17,
    xl: 20,
    '2xl': 26,
    '3xl': 32,
  },
  lineHeight: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
  },
  // Overlines em caixa alta usam tracking largo
  letterSpacing: {
    overline: 1.2,
    display: -0.3,
  },
};

/** Estilo de texto para labels em caixa alta (overlines) */
export const overline = {
  fontFamily: typography.fontFamily.semi,
  fontSize: 11.5,
  letterSpacing: typography.letterSpacing.overline,
  textTransform: 'uppercase' as const,
};

/** Estilo de display serif para títulos e números-chave */
export const display = {
  fontFamily: typography.fontFamily.serif,
  letterSpacing: typography.letterSpacing.display,
};
