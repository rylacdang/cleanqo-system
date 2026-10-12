<?php

namespace App\Services\Report;

use App\Models\Booking;
use Carbon\Carbon;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use XMLWriter;
use ZipArchive;

class ReportSpreadsheetExporter
{
    /**
     * Create a new class instance.
     */
    public function __construct() {}

    /**
     * Download a formatted Excel workbook without loading all bookings into memory.
     *
     * @param  iterable<Booking>  $bookings
     */
    public function download(iterable $bookings, Carbon $start, Carbon $end): StreamedResponse
    {
        $filename = sprintf('cleanqo-analytics-%s-to-%s.xlsx', $start->format('Ymd'), $end->format('Ymd'));

        return response()->streamDownload(function () use ($bookings, $start, $end): void {
            $sheetPath = tempnam(storage_path('app'), 'report-sheet-');
            $archivePath = tempnam(storage_path('app'), 'report-xlsx-');

            try {
                if ($sheetPath === false || $archivePath === false) {
                    throw new RuntimeException('Unable to create report export files.');
                }

                $this->writeSheet($sheetPath, $bookings, $start, $end);
                $zip = new ZipArchive;

                if ($zip->open($archivePath, ZipArchive::OVERWRITE) !== true) {
                    throw new RuntimeException('Unable to create report workbook.');
                }

                $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
                $zip->addFromString('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
                $zip->addFromString('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Bookings" sheetId="1" r:id="rId1"/></sheets></workbook>');
                $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
                $zip->addFromString('xl/styles.xml', $this->styles());
                $zip->addFile($sheetPath, 'xl/worksheets/sheet1.xml');

                if (! $zip->close()) {
                    throw new RuntimeException('Unable to finish report workbook.');
                }

                readfile($archivePath);
            } finally {
                foreach ([$sheetPath, $archivePath] as $path) {
                    if (is_string($path) && is_file($path)) {
                        unlink($path);
                    }
                }
            }
        }, $filename, ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
    }

    /**
     * Write wide columns, wrapped rows, filters, and a frozen header.
     *
     * @param  iterable<Booking>  $bookings
     */
    private function writeSheet(string $path, iterable $bookings, Carbon $start, Carbon $end): void
    {
        $xml = new XMLWriter;
        $xml->openUri($path);
        $xml->startDocument('1.0', 'UTF-8');
        $xml->startElementNS(null, 'worksheet', 'http://schemas.openxmlformats.org/spreadsheetml/2006/main');
        $xml->writeRaw('<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane xSplit="1" ySplit="4" topLeftCell="B5" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>');
        $xml->writeRaw('<sheetFormatPr defaultRowHeight="24"/><cols>');
        foreach ([25, 23, 26, 22, 26, 27, 14, 12, 20, 17, 17, 22, 25, 42, 65] as $index => $width) {
            $column = $index + 1;
            $xml->writeRaw("<col min=\"{$column}\" max=\"{$column}\" width=\"{$width}\" customWidth=\"1\"/>");
        }
        $xml->writeRaw('</cols>');
        $xml->startElement('sheetData');
        $this->writeRow($xml, 1, ['CleanQo — Booking Report'], 0, 34);
        $this->writeRow($xml, 2, [$start->format('M d, Y').' – '.$end->format('M d, Y').' | Amounts include paid and unpaid bookings.'], 1, 25);
        $this->writeRow($xml, 4, ['Booking Code', 'Created At', 'Customer Name', 'Customer Phone', 'Service Mode', 'Service Type', 'Weight (kg)', 'Loads', 'Total Amount (PHP)', 'Payment Status', 'Payment Method', 'Booking Status', 'Assigned Staff', 'Assigned Machines', 'Add-on Supplies'], 2, 34);
        $row = 4;

        foreach ($bookings as $booking) {
            $row++;
            $machines = array_filter([
                $booking->assignedWasher ? 'Washer: '.$booking->assignedWasher->name.' ('.$booking->assignedWasher->code.')' : null,
                $booking->assignedDryer ? 'Dryer: '.$booking->assignedDryer->name.' ('.$booking->assignedDryer->code.')' : null,
                ! $booking->assignedWasher && ! $booking->assignedDryer && $booking->assignedMachine ? $booking->assignedMachine->name.' ('.$booking->assignedMachine->code.')' : null,
            ]);
            $supplies = $booking->items->map(fn ($item) => sprintf('%dx %s (₱%s)', $item->quantity, $item->supply_name, number_format((float) $item->subtotal, 2)))->all();
            $lines = max(2, count($machines), array_sum(array_map(fn ($line) => max(1, (int) ceil(mb_strlen($line) / 55)), $supplies)));
            $this->writeRow($xml, $row, [
                $booking->booking_code,
                $booking->created_at->format('M d, Y h:i A'),
                $booking->customer_name,
                $booking->customer_phone ?? 'N/A',
                $booking->service_mode->label(),
                $booking->service_type->label(),
                $booking->weight_kg === null ? 'Pending' : (float) $booking->weight_kg,
                $booking->loads_count === null ? 'Pending' : (int) $booking->loads_count,
                $booking->total_amount === null ? 'Pending' : (float) $booking->total_amount,
                ucfirst($booking->payment_status),
                strtoupper($booking->payment_method),
                $booking->status->label(),
                $booking->assignedStaff?->name ?? 'Unassigned',
                implode("\n", $machines) ?: 'None',
                implode("\n", $supplies) ?: 'None',
            ], $row % 2 === 1 ? 3 : 4, min(409, $lines * 17 + 12));
        }

        $xml->endElement();
        $xml->writeRaw('<autoFilter ref="A4:O'.$row.'"/><mergeCells count="2"><mergeCell ref="A1:F1"/><mergeCell ref="A2:O2"/></mergeCells>');
        $xml->writeRaw('<pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/>');
        $xml->endElement();
        $xml->endDocument();
        $xml->flush();
    }

    /**
     * Preserve text cells and write amounts as numeric currency cells.
     *
     * @param  array<int, string|int|float>  $values
     */
    private function writeRow(XMLWriter $xml, int $row, array $values, int $style, int $height): void
    {
        $xml->startElement('row');
        $xml->writeAttribute('r', (string) $row);
        $xml->writeAttribute('ht', (string) $height);
        $xml->writeAttribute('customHeight', '1');
        foreach ($values as $index => $value) {
            $xml->startElement('c');
            $xml->writeAttribute('r', chr(65 + $index).$row);
            $cellStyle = $style;
            if ($row > 4 && $index === 3) {
                $cellStyle = $style + 4;
            } elseif ($row > 4 && $index === 8 && is_numeric($value)) {
                $cellStyle = $style + 2;
            }
            $xml->writeAttribute('s', (string) $cellStyle);
            if (is_int($value) || is_float($value)) {
                $xml->writeElement('v', (string) $value);
            } else {
                $xml->writeAttribute('t', 'inlineStr');
                $xml->startElement('is');
                $xml->startElement('t');
                $xml->writeAttribute('xml:space', 'preserve');
                $xml->text(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $value) ?? '');
                $xml->endElement();
                $xml->endElement();
            }
            $xml->endElement();
        }
        $xml->endElement();
    }

    /**
     * Define the report title, cyan header, alternating rows, and peso formatting.
     */
    private function styles(): string
    {
        return <<<'XML'
        <?xml version="1.0" encoding="UTF-8"?>
        <styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;₱&quot;#,##0.00"/></numFmts>
          <fonts count="3"><font><sz val="11"/><name val="Calibri"/><color rgb="FF1E293B"/></font><font><b/><sz val="18"/><name val="Calibri"/><color rgb="FF0F172A"/></font><font><b/><sz val="11"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font></fonts>
          <fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0891B2"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF0F9FF"/><bgColor indexed="64"/></patternFill></fill></fills>
          <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
          <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
          <cellXfs count="9">
            <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>
            <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>
            <xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf>
            <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top" horizontal="left" indent="1"/></xf>
            <xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top" horizontal="left" indent="1"/></xf>
            <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment wrapText="1" vertical="top" horizontal="left" indent="1"/></xf>
            <xf numFmtId="164" fontId="0" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment wrapText="1" vertical="top" horizontal="left" indent="1"/></xf>
            <xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment wrapText="1" vertical="top" horizontal="left" indent="1"/></xf>
            <xf numFmtId="49" fontId="0" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment wrapText="1" vertical="top" horizontal="left" indent="1"/></xf>
          </cellXfs>
          <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
        </styleSheet>
        XML;
    }
}
