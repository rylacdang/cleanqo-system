import React, { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

interface BubblesMarkdownProps {
  content: string;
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
 */
function renderInlineFormatted(rawText: string) {
  if (!rawText) return null;

  // Split by **bold**, *italic*, or `code`
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = rawText.split(tokenRegex);

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <Text key={index} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </Text>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <Text key={index} className="italic text-slate-800">
          {part.slice(1, -1)}
        </Text>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <Text
          key={index}
          className="font-mono text-[11px] bg-slate-100 text-[#0284A8] px-1 py-0.5 rounded"
        >
          {part.slice(1, -1)}
        </Text>
      );
    }
    return <Text key={index}>{part}</Text>;
  });
}

/**
 * Strips markdown and extracts only the first sentence/paragraph line for clean preview snippets.
 */
export function stripMarkdown(raw: string): string {
  if (!raw) return '';

  // Extract only the first non-empty meaningful line
  const lines = raw.split(/\r?\n/);
  let firstMeaningful = '';

  for (const line of lines) {
    const trimmed = line.trim();
    // Skip empty lines, code block fences, or table delimiters
    if (!trimmed || trimmed.startsWith('```') || /^\|[\s\-:|]+\|$/.test(trimmed)) {
      continue;
    }
    firstMeaningful = trimmed;
    break;
  }

  if (!firstMeaningful) return '';

  return (
    firstMeaningful
      // Remove table pipes with spaces
      .replace(/\|/g, ' ')
      // Remove headings (# Heading)
      .replace(/^#{1,6}\s+/, '')
      // Remove bold and italic (***text***, **text**, *text*, __text__, _text_)
      .replace(/\*\*\*([^*]+)\*\*\*/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/___([^_]+)___/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
      // Remove inline code (`code`)
      .replace(/`([^`]+)`/g, '$1')
      // Remove bullet list markers (- item, * item, + item)
      .replace(/^[-*+]\s+/, '')
      // Remove numbered list markers (1. item)
      .replace(/^\d+\.\s+/, '')
      // Remove horizontal rules
      .replace(/^[-*_]{3,}\s*$/, '')
      // Collapse multiple spaces into one
      .replace(/\s{2,}/g, ' ')
      .trim()
  );
}

/**
 * Checks if a line matches a table delimiter pattern: | --- | :---: |
 */
function isTableDelimiter(line: string): boolean {
  return /^\|[\s\-:|]+\|$/.test(line.trim());
}

/**
 * Splits a markdown table row into trimmed cell strings
 */
function parseTableRow(line: string): string[] {
  const trimmed = line.trim();
  const withoutOuterPipes = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return withoutOuterPipes.split('|').map((c) => c.trim());
}

interface MarkdownTableProps {
  headers: string[];
  rows: string[][];
  isLast?: boolean;
}

const MarkdownTable = React.memo(function MarkdownTable({
  headers,
  rows,
  isLast,
}: MarkdownTableProps) {
  // Compute synchronized column widths based on maximum content length in each column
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
      // Generous readable column width: ~8.5px per character + 24px padding (min: 110px, max: 230px)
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
      className={`my-2 max-w-full ${isLast ? 'mb-0' : 'mb-2.5'}`}
    >
      <View className="rounded-xl border border-slate-200/90 overflow-hidden bg-white shadow-2xs">
        {/* Table Header */}
        <View className="flex-row bg-[#F0F9FC] border-b border-slate-200/90">
          {headers.map((header, colIdx) => (
            <View
              key={colIdx}
              style={{
                width: colWidths[colIdx],
                paddingHorizontal: 12,
                paddingVertical: 8,
                justifyContent: 'center',
                borderRightWidth: colIdx < numCols - 1 ? 1 : 0,
                borderRightColor: '#CBD5E1',
              }}
            >
              <Text className="text-xs font-bold text-slate-800 text-left tracking-tight">
                {renderInlineFormatted(header)}
              </Text>
            </View>
          ))}
        </View>

        {/* Table Body Rows */}
        {rows.map((row, rowIdx) => (
          <View
            key={rowIdx}
            className={`flex-row border-b border-slate-100 last:border-b-0 ${
              rowIdx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'
            }`}
          >
            {Array.from({ length: numCols }).map((_, colIdx) => {
              const cell = row[colIdx] || '';
              return (
                <View
                  key={colIdx}
                  style={{
                    width: colWidths[colIdx],
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    justifyContent: 'center',
                    borderRightWidth: colIdx < numCols - 1 ? 1 : 0,
                    borderRightColor: '#E2E8F0',
                  }}
                >
                  <Text className="text-xs font-normal leading-snug text-slate-700 text-left">
                    {renderInlineFormatted(cell)}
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
}: BubblesMarkdownProps) {
  const blocks = useMemo(() => {
    const rawLines = content.split('\n');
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
        i += 2; // skip header + delimiter row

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

      // Regular Paragraph Line
      parsedBlocks.push({
        type: 'paragraph',
        text: trimmed,
      });
      i++;
    }

    return parsedBlocks;
  }, [content]);

  return (
    <View className="w-full">
      {blocks.map((block, index) => {
        const isLast = index === blocks.length - 1;

        switch (block.type) {
          case 'heading': {
            const sizeClass =
              block.level === 1
                ? 'text-base font-black text-slate-900 mt-2 mb-1.5'
                : block.level === 2
                  ? 'text-sm font-extrabold text-slate-900 mt-2 mb-1'
                  : 'text-xs font-bold text-slate-900 mt-1.5 mb-1 uppercase tracking-wider text-slate-600';
            return (
              <Text key={index} className={sizeClass}>
                {renderInlineFormatted(block.text)}
              </Text>
            );
          }

          case 'bullet_list':
            return (
              <View key={index} className={`my-1 pl-0.5 ${isLast ? 'mb-0' : 'mb-2'}`}>
                {block.items.map((item, itemIdx) => (
                  <View key={itemIdx} className="flex-row items-start py-0.5">
                    <View className="h-1.5 w-1.5 rounded-full bg-[#01B5E5] mt-1.5 mr-2 shrink-0" />
                    <Text className="flex-1 text-sm font-normal leading-normal text-slate-800">
                      {renderInlineFormatted(item)}
                    </Text>
                  </View>
                ))}
              </View>
            );

          case 'numbered_list':
            return (
              <View key={index} className={`my-1 pl-0.5 ${isLast ? 'mb-0' : 'mb-2'}`}>
                {block.items.map((item, itemIdx) => (
                  <View key={itemIdx} className="flex-row items-start py-0.5">
                    <Text className="text-sm font-bold text-[#01B5E5] mr-1.5 shrink-0">
                      {item.number}.
                    </Text>
                    <Text className="flex-1 text-sm font-normal leading-normal text-slate-800">
                      {renderInlineFormatted(item.text)}
                    </Text>
                  </View>
                ))}
              </View>
            );

          case 'table':
            return (
              <MarkdownTable
                key={index}
                headers={block.headers}
                rows={block.rows}
                isLast={isLast}
              />
            );

          case 'code_block':
            return (
              <View
                key={index}
                className={`my-2 rounded-xl bg-slate-900 px-3.5 py-3 shadow-2xs ${
                  isLast ? 'mb-0' : 'mb-2.5'
                }`}
              >
                {block.language ? (
                  <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                    {block.language}
                  </Text>
                ) : null}
                <Text className="font-mono text-xs text-slate-100 leading-relaxed">
                  {block.code}
                </Text>
              </View>
            );

          case 'hr':
            return <View key={index} className="h-px bg-slate-200 my-2 w-full" />;

          case 'paragraph':
          default:
            return (
              <Text
                key={index}
                className={`text-sm font-normal leading-relaxed text-slate-800 ${
                  isLast ? 'mb-0' : 'mb-2'
                }`}
              >
                {renderInlineFormatted(block.text)}
              </Text>
            );
        }
      })}
    </View>
  );
});
