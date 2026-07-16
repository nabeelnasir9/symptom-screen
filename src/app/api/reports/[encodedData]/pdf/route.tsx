// GET /api/reports/[encodedData]/pdf
// Decodes the same compressed payload the results page holds, renders a PDF, streams it back.

import { renderToBuffer } from "@react-pdf/renderer";
import { decodeReport } from "@/lib/encoding";
import { ReportDocument } from "@/lib/pdf-document";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ encodedData: string }> },
) {
  const { encodedData } = await params;
  const report = decodeReport(encodedData);

  if (!report) {
    return new Response("Invalid or corrupted report data.", { status: 400 });
  }

  const buffer = await renderToBuffer(<ReportDocument report={report} />);

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="deficiency-screening-report.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
