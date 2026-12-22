/** Renders verse markup (see src/bible/markup.ts) as nested <Text>. */
import { Fragment, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, type AccessibilityRole, type StyleProp, type TextStyle } from 'react-native';

import { parseVerse, type AsideKind } from '@/bible/markup';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { settings, useSetting } from '@/settings';

export type VerseTextProps = {
  text: string;
  fontSize: number;
  /** verse number shown before the text */
  label?: string;
  labelColor?: string;
  /** small tag after the verse number, e.g. "extra" for a verse the KJV doesn't have */
  badge?: string;
  redLetters?: boolean;
  /** show tagged Strong's numbers after their words */
  showStrongs?: boolean;
  /** bold the words tagged with these Strong's numbers */
  emphasize?: ReadonlySet<string>;
  onStrongPress?: (number: string) => void;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  /** inline content after the text, e.g. a tappable "note" marker */
  trailing?: ReactNode;
  /** line height as a multiple of the font size */
  lineSpacing?: number;
  fontFamily?: 'sans' | 'serif' | 'mono';
  accessibilityRole?: AccessibilityRole;
};

export function VerseText({
  text,
  fontSize,
  label,
  labelColor,
  badge,
  redLetters = true,
  showStrongs = false,
  emphasize,
  onStrongPress,
  numberOfLines,
  style,
  trailing,
  lineSpacing = 1.55,
  fontFamily,
  accessibilityRole,
}: VerseTextProps) {
  const theme = useTheme();
  const spans = parseVerse(text);
  const lineHeight = Math.round(fontSize * lineSpacing);
  const family = fontFamily && fontFamily !== 'sans' ? Fonts[fontFamily] : undefined;
  // [bracketed] / {braced} and (parenthesized) text, delimiters included: independent size, opacity, and color
  const [asideSize] = useSetting(settings.asideSize);
  const [asideOpacity] = useSetting(settings.asideOpacity);
  const [asideColor] = useSetting(settings.asideColor);
  const [parenSize] = useSetting(settings.parenSize);
  const [parenOpacity] = useSetting(settings.parenOpacity);
  const [parenColor] = useSetting(settings.parenColor);
  const asideStyle = (kind: AsideKind, red: boolean): TextStyle => {
    const isParen = kind === 'paren';
    const size = Math.min(isParen ? parenSize : asideSize, 100);
    const opacity = isParen ? parenOpacity : asideOpacity;
    const custom = isParen ? parenColor : asideColor;
    const base = custom || (red && redLetters ? theme.redLetter : theme.text);
    return { fontSize: (fontSize * size) / 100, color: blendColor(base, theme.background, opacity) };
  };
  const textStyle = (s: { red: boolean; italic: boolean; aside: AsideKind | null }) => [
    s.red && redLetters && { color: theme.redLetter },
    s.aside && asideStyle(s.aside, s.red),
    s.italic && styles.italic,
  ];

  // a word is tagged by the Strong's markers right after it
  const emphasized = new Set<number>();
  if (emphasize?.size) {
    spans.forEach((s, i) => {
      if (s.kind !== 'text') return;
      for (let j = i + 1; j < spans.length && spans[j].kind === 'strong'; j++) {
        const next = spans[j];
        if (next.kind === 'strong' && emphasize.has(next.number)) emphasized.add(i);
      }
    });
  }

  return (
    <Text
      style={[{ color: theme.text, fontSize, lineHeight, fontFamily: family }, style]}
      numberOfLines={numberOfLines}
      accessibilityRole={accessibilityRole}
      {...(Platform.OS === 'web' ? ({ dataSet: { verseText: '1' } } as object) : {})}>
      {label ? (
        <Text style={[styles.label, { color: labelColor ?? theme.textSecondary, fontSize: fontSize * 0.62 }]}>{label} </Text>
      ) : null}
      {badge ? (
        <Text style={[styles.badge, { color: theme.textSecondary, backgroundColor: theme.backgroundElement, fontSize: fontSize * 0.55 }]}>
          {` ${badge} `}
        </Text>
      ) : null}
      {badge ? ' ' : null}
      {spans.map((s, i) => {
        switch (s.kind) {
          case 'text': {
            if (!emphasized.has(i)) {
              return (
                <Text key={i} style={textStyle(s)}>
                  {s.text}
                </Text>
              );
            }
            // keep the leading space out of the highlighted part
            const lead = /^\s*/.exec(s.text)?.[0] ?? '';
            return (
              <Fragment key={i}>
                {lead}
                <Text style={[styles.emphasis, { backgroundColor: theme.backgroundSelected }, textStyle(s)]}>
                  {s.text.slice(lead.length)}
                </Text>
              </Fragment>
            );
          }
          case 'strong':
            if (!showStrongs) return null;
            return (
              <Text
                key={i}
                onPress={onStrongPress ? () => onStrongPress(s.number) : undefined}
                style={[styles.strong, { color: theme.tint, fontSize: fontSize * 0.6 }]}>
                {s.number}
              </Text>
            );
          case 'break':
            return <Fragment key={i}>{'\n' + ' '.repeat(s.indent)}</Fragment>;
        }
      })}
      {trailing}
    </Text>
  );
}

/** Blends two "#rrggbb" colors at `percent` opacity into a solid "#rrggbb" so copy/paste keeps the color. */
function blendColor(color: string, background: string, percent: number) {
  const fg = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  const bg = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(background);
  if (!fg || !bg || percent >= 100) return color;
  const a = Math.max(0, Math.min(100, percent)) / 100;
  const mix = (f: string, b: string) =>
    Math.round(parseInt(f, 16) * a + parseInt(b, 16) * (1 - a))
      .toString(16)
      .padStart(2, '0');
  return `#${mix(fg[1], bg[1])}${mix(fg[2], bg[2])}${mix(fg[3], bg[3])}`;
}

const styles = StyleSheet.create({
  label: { fontWeight: '700' },
  badge: { fontWeight: '600', fontStyle: 'italic', letterSpacing: 0.3 },
  italic: { fontStyle: 'italic' },
  emphasis: { fontWeight: '700' },
  strong: { fontWeight: '600' },
});
