import { themeStyle, themeColor, useTheme } from '@/theme';
import React, { useMemo } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { BubblesStreamText } from './bubbles-stream-text';

export interface BubblesMarkdownProps {
  content: string;
  streaming?: boolean;
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

type MarkdownBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'bullet_list'; items: string[] }
  | { type: 'numbered_list'; items: { number: string; text: string }[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'code_block'; code: string; language?: string }
  | { type: 'hr' }
  | { type: 'paragraph'; text: string };

/**
 * Parses and renders inline formatting: **bold**, *italic*, and `code`
 * Uses direct explicit styling to guarantee cross-platform visibility in light and dark modes.
 */
function renderInlineFormatted(
  rawText: string,
  theme: 'light' | 'dark' = 'light',
  size: 'sm' | 'md' | 'lg' = 'md',
  animate = false,
) {
  if (!rawText) return null;

  const isDark = theme === 'dark';
  const isLg = size === 'lg';
  const fontSize = isLg ? 16 : 14;
  const lineHeight = isLg ? 24 : 20;

  // Split by **bold**, *italic*, or `code`
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = rawText.split(tokenRegex);

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <Text
          key={index}
          style={themeStyle({
            fontWeight: '700',
            color: isDark ? '#FFFFFF' : '#0F172A',
            fontSize,
            lineHeight,
          })}
        >
          <BubblesStreamText
            text={part.slice(2, -2)}
            color={themeColor(isDark ? '#FFFFFF' : '#0F172A')}
            animate={animate}
          />
        </Text>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <Text
          key={index}
          style={themeStyle({
            fontStyle: 'italic',
            color: isDark ? '#E2E8F0' : '#334155',
            fontSize,
            lineHeight,
          })}
        >
          <BubblesStreamText
            text={part.slice(1, -1)}
            color={themeColor(isDark ? '#E2E8F0' : '#334155')}
            animate={animate}
          />
        </Text>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <Text
          key={index}
          style={themeStyle({
            fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#F1F5F9',
            color: isDark ? '#38BDF8' : '#0284A8',
            fontSize: isLg ? 13 : 11,
            paddingHorizontal: 4,
            paddingVertical: 1,
            borderRadius: 4,
          })}
        >
          <BubblesStreamText
            text={part.slice(1, -1)}
            color={themeColor(isDark ? '#38BDF8' : '#0284A8')}
            animate={animate}
          />
        </Text>
      );
    }
    return (
      <Text
        key={index}
        style={themeStyle({
          color: isDark ? '#F1F5F9' : '#1E293B',
          fontSize,
          lineHeight,
        })}
      >
        <BubblesStreamText
          text={part}
          color={themeColor(isDark ? '#F1F5F9' : '#1E293B')}
          animate={animate}
        />
      </Text>
    );
  });
}

/**
 * Strips markdown and extracts only the first sentence/paragraph line for clean preview snippets.
 */
export function stripMarkdown(raw: string): string {
  if (!raw) return '';

  const lines = raw.split(/\r?\n/);
  let firstMeaningful = '';

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('```') || /^\|[\s\-:|]+\|$/.test(trimmed)) {
      continue;
    }
    firstMeaningful = trimmed;
    break;
  }

  if (!firstMeaningful) return '';

  return firstMeaningful
    .replace(/\|/g, ' ')
    .replace(/^#{1,6}\s+/, '')
    .replace(/\*\*\*([^*]+)\*\*\*/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/___([^_]+)___/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^[-*+]\s+/, '')
    .replace(/^\d+\.\s+/, '')
    .replace(/^[-*_]{3,}\s*$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function isTableDelimiter(line: string): boolean {
  return /^\|[\s\-:|]+\|$/.test(line.trim());
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim();
  const withoutOuterPipes = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return withoutOuterPipes.split('|').map((c) => c.trim());
}

interface MarkdownTableProps {
  animate?: boolean;
  headers: string[];
  rows: string[][];
  isLast?: boolean;
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

const MarkdownTable = React.memo(function MarkdownTable({
  animate = false,
  headers,
  rows,
  isLast,
  theme: themeOverride,
  size = 'md',
}: MarkdownTableProps) {
  const { resolved } = useTheme();
  const theme = themeOverride ?? resolved;
  const isDark = theme === 'dark';
  const colWidths = useMemo(() => {
    const numCols = Math.max(headers.length, ...rows.map((r) => r.length));
    const widths: number[] = [];

    for (let c = 0; c < numCols; c++) {
      let maxLen = (headers[c] || '').length;
      for (const row of rows) {
        const cell = row[c] || '';
        if (cell.length > maxLen) {
          maxLen = cell.length;
        }
      }
      const calculated = Math.max(110, Math.min(230, maxLen * 8.5 + 24));
      widths.push(Math.round(calculated));
    }
    return widths;
  }, [headers, rows]);

  const numCols = colWidths.length;

  return (
    <ScrollView
      horizontal
      bounces={false}
      nestedScrollEnabled
      showsHorizontalScrollIndicator={false}
      style={{
        marginVertical: 6,
        marginBottom: isLast ? 0 : 8,
        maxWidth: '100%',
      }}
    >
      <View
        style={themeStyle({
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(203, 213, 225, 0.9)',
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#FFFFFF',
          overflow: 'hidden',
        })}
      >
        {/* Table Header */}
        <View
          style={themeStyle({
            flexDirection: 'row',
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#F0F9FC',
            borderBottomWidth: 1,
            borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.15)' : '#CBD5E1',
          })}
        >
          {headers.map((header, colIdx) => (
            <View
              key={colIdx}
              style={themeStyle({
                width: colWidths[colIdx],
                paddingHorizontal: 12,
                paddingVertical: 8,
                justifyContent: 'center',
                borderRightWidth: colIdx < numCols - 1 ? 1 : 0,
                borderRightColor: isDark ? 'rgba(255, 255, 255, 0.15)' : '#CBD5E1',
              })}
            >
              <Text
                style={themeStyle({
                  fontSize: 12,
                  fontWeight: '700',
                  color: isDark ? '#FFFFFF' : '#1E293B',
                  textAlign: 'left',
                })}
              >
                {renderInlineFormatted(header, theme, size, animate)}
              </Text>
            </View>
          ))}
        </View>

        {/* Table Body Rows */}
        {rows.map((row, rowIdx) => (
          <View
            key={rowIdx}
            style={themeStyle({
              flexDirection: 'row',
              borderBottomWidth: rowIdx === rows.length - 1 ? 0 : 1,
              borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0',
              backgroundColor: isDark
                ? rowIdx % 2 === 1
                  ? 'rgba(255, 255, 255, 0.04)'
                  : 'transparent'
                : rowIdx % 2 === 1
                  ? '#F8FAFC'
                  : '#FFFFFF',
            })}
          >
            {Array.from({ length: numCols }).map((_, colIdx) => {
              const cell = row[colIdx] || '';
              return (
                <View
                  key={colIdx}
                  style={themeStyle({
                    width: colWidths[colIdx],
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    justifyContent: 'center',
                    borderRightWidth: colIdx < numCols - 1 ? 1 : 0,
                    borderRightColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                  })}
                >
                  <Text
                    style={themeStyle({
                      fontSize: 12,
                      fontWeight: '400',
                      color: isDark ? '#E2E8F0' : '#334155',
                      textAlign: 'left',
                    })}
                  >
                    {renderInlineFormatted(cell, theme, size, animate)}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
});

export const BubblesMarkdown = React.memo(function BubblesMarkdown({
  content,
  streaming = false,
  theme: themeOverride,
  size = 'md',
}: BubblesMarkdownProps) {
  const { resolved } = useTheme();
  const theme = themeOverride ?? resolved;
  const reduceMotion = useReducedMotion();
  const animate = streaming && !reduceMotion;
  const isDark = theme === 'dark';
  const isLg = size === 'lg';
  const textColor = isDark ? '#F1F5F9' : '#1E293B';
  const fontSize = isLg ? 16 : 14;
  const lineHeight = isLg ? 24 : 20;

  const blocks = useMemo(() => {
    if (!content) return [];
    const rawLines = content.split(/\r?\n/);
    const parsedBlocks: MarkdownBlock[] = [];

    let i = 0;
    while (i < rawLines.length) {
      const line = rawLines[i];
      const trimmed = line.trim();

      // Empty line -> skip
      if (!trimmed) {
        i++;
        continue;
      }

      // Fenced Code Block: ```
      if (trimmed.startsWith('```')) {
        const lang = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < rawLines.length && !rawLines[i].trim().startsWith('```')) {
          codeLines.push(rawLines[i]);
          i++;
        }
        if (i < rawLines.length) i++; // skip closing ```
        parsedBlocks.push({
          type: 'code_block',
          code: codeLines.join('\n'),
          language: lang,
        });
        continue;
      }

      // Markdown Table: starts and ends with |
      if (
        trimmed.startsWith('|') &&
        trimmed.endsWith('|') &&
        i + 1 < rawLines.length &&
        isTableDelimiter(rawLines[i + 1])
      ) {
        const headers = parseTableRow(trimmed);
        i += 2;

        const rows: string[][] = [];
        while (
          i < rawLines.length &&
          rawLines[i].trim().startsWith('|') &&
          rawLines[i].trim().endsWith('|')
        ) {
          rows.push(parseTableRow(rawLines[i]));
          i++;
        }

        parsedBlocks.push({
          type: 'table',
          headers,
          rows,
        });
        continue;
      }

      // Horizontal Rule: --- or ***
      if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
        parsedBlocks.push({ type: 'hr' });
        i++;
        continue;
      }

      // Headings: #, ##, ###
      if (trimmed.startsWith('#')) {
        const match = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (match) {
          parsedBlocks.push({
            type: 'heading',
            level: match[1].length,
            text: match[2],
          });
          i++;
          continue;
        }
      }

      // Bullet List: group consecutive bullet items (- item or * item)
      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [trimmed.replace(/^[-*]\s+/, '')];
        i++;
        while (i < rawLines.length) {
          const nextTrimmed = rawLines[i].trim();
          if (/^[-*]\s+/.test(nextTrimmed)) {
            items.push(nextTrimmed.replace(/^[-*]\s+/, ''));
            i++;
          } else {
            break;
          }
        }
        parsedBlocks.push({
          type: 'bullet_list',
          items,
        });
        continue;
      }

      // Numbered List: group consecutive numbered items (1. item, 2. item)
      const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
      if (numMatch) {
        const items = [{ number: numMatch[1], text: numMatch[2] }];
        i++;
        while (i < rawLines.length) {
          const nextTrimmed = rawLines[i].trim();
          const nextMatch = nextTrimmed.match(/^(\d+)\.\s+(.+)$/);
          if (nextMatch) {
            items.push({ number: nextMatch[1], text: nextMatch[2] });
            i++;
          } else {
            break;
          }
        }
        parsedBlocks.push({
          type: 'numbered_list',
          items,
        });
        continue;
      }

      // Keep consecutive detail lines together; blank lines separate groups.
      const paragraphLines = [trimmed];
      i++;
      while (i < rawLines.length) {
        const nextTrimmed = rawLines[i].trim();
        const startsBlock =
          /^(?:#{1,4}\s|[-*]\s|\d+\.\s|```|\|)/.test(nextTrimmed) ||
          /^(?:---|\*\*\*|___)$/.test(nextTrimmed);

        if (!nextTrimmed || startsBlock) break;

        paragraphLines.push(nextTrimmed);
        i++;
      }
      parsedBlocks.push({
        type: 'paragraph',
        text: paragraphLines.join('\n'),
      });
    }

    return parsedBlocks;
  }, [content]);

  if (!blocks.length) return null;

  return (
    <View style={{ width: '100%' }}>
      {blocks.map((block, index) => {
        const isLast = index === blocks.length - 1;

        switch (block.type) {
          case 'heading': {
            const hFontSize =
              block.level === 1 ? (isLg ? 20 : 17) : block.level === 2 ? (isLg ? 18 : 15) : 13;
            const hLineHeight = hFontSize + 6;
            return (
              <View
                key={index}
                style={{
                  marginTop: 6,
                  marginBottom: 4,
                  width: '100%',
                }}
              >
                <Text
                  style={themeStyle({
                    fontSize: hFontSize,
                    lineHeight: hLineHeight,
                    fontWeight: '700',
                    color: isDark ? '#FFFFFF' : '#0F172A',
                    textTransform: block.level === 3 ? 'uppercase' : 'none',
                    letterSpacing: block.level === 3 ? 0.6 : -0.2,
                  })}
                >
                  {renderInlineFormatted(block.text, theme, size, animate)}
                </Text>
              </View>
            );
          }

          case 'bullet_list':
            return (
              <View
                key={index}
                style={{
                  marginTop: 2,
                  marginBottom: isLast ? 0 : 12,
                  paddingLeft: 14,
                  width: '100%',
                }}
              >
                {block.items.map((item, itemIdx) => (
                  <View
                    key={itemIdx}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      marginVertical: 2,
                    }}
                  >
                    <View
                      style={themeStyle({
                        width: isLg ? 7 : 6,
                        height: isLg ? 7 : 6,
                        borderRadius: 4,
                        backgroundColor: isDark ? '#38BDF8' : '#01B5E5',
                        marginTop: isLg ? 8 : 7,
                        marginRight: 10,
                        flexShrink: 0,
                      })}
                    />
                    <Text
                      style={themeStyle({
                        flex: 1,
                        fontSize,
                        lineHeight,
                        color: textColor,
                      })}
                    >
                      {renderInlineFormatted(item, theme, size, animate)}
                    </Text>
                  </View>
                ))}
              </View>
            );

          case 'numbered_list':
            return (
              <View
                key={index}
                style={{
                  marginTop: 2,
                  marginBottom: isLast ? 0 : 12,
                  paddingLeft: 14,
                  width: '100%',
                }}
              >
                {block.items.map((item, itemIdx) => (
                  <View
                    key={itemIdx}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      marginVertical: 2,
                    }}
                  >
                    <Text
                      style={themeStyle({
                        fontSize,
                        lineHeight,
                        fontWeight: '700',
                        color: isDark ? '#38BDF8' : '#01B5E5',
                        marginRight: 8,
                        flexShrink: 0,
                      })}
                    >
                      {item.number}.
                    </Text>
                    <Text
                      style={themeStyle({
                        flex: 1,
                        fontSize,
                        lineHeight,
                        color: textColor,
                      })}
                    >
                      {renderInlineFormatted(item.text, theme, size, animate)}
                    </Text>
                  </View>
                ))}
              </View>
            );

          case 'table':
            return (
              <MarkdownTable
                animate={animate}
                key={index}
                headers={block.headers}
                rows={block.rows}
                isLast={isLast}
                theme={theme}
                size={size}
              />
            );

          case 'code_block':
            return (
              <View
                key={index}
                style={themeStyle({
                  marginVertical: 6,
                  marginBottom: isLast ? 0 : 8,
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  backgroundColor: isDark ? 'rgba(0, 0, 0, 0.6)' : '#0F172A',
                  borderWidth: isDark ? 1 : 0,
                  borderColor: 'rgba(255, 255, 255, 0.15)',
                })}
              >
                {block.language ? (
                  <Text
                    style={themeStyle({
                      fontSize: 10,
                      fontWeight: '700',
                      color: '#38BDF8',
                      textTransform: 'uppercase',
                      letterSpacing: 1,
                      marginBottom: 6,
                    })}
                  >
                    {block.language}
                  </Text>
                ) : null}
                <Text
                  style={themeStyle({
                    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                    fontSize: 12,
                    color: '#F8FAFC',
                    lineHeight: 18,
                  })}
                >
                  <BubblesStreamText
                    text={block.code}
                    color={themeColor('#F8FAFC')}
                    animate={animate}
                  />
                </Text>
              </View>
            );

          case 'hr':
            return (
              <View
                key={index}
                style={themeStyle({
                  height: 1,
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.15)' : '#E2E8F0',
                  marginVertical: 8,
                  width: '100%',
                })}
              />
            );

          case 'paragraph':
          default:
            return (
              <View
                key={index}
                style={{
                  marginBottom: isLast
                    ? 0
                    : blocks[index + 1]?.type === 'bullet_list' ||
                        blocks[index + 1]?.type === 'numbered_list'
                      ? 4
                      : 8,
                  width: '100%',
                }}
              >
                <Text
                  style={themeStyle({
                    fontSize,
                    lineHeight,
                    color: textColor,
                  })}
                >
                  {renderInlineFormatted(block.text, theme, size, animate)}
                </Text>
              </View>
            );
        }
      })}
    </View>
  );
});
