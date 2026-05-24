import { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { generateCompliancePDF, type PDFReportData } from '../lib/generatePDF';

interface PDFExportButtonProps {
  data: PDFReportData;
  variant?: 'default' | 'compact';
}

export function PDFExportButton({ data, variant = 'default' }: PDFExportButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      // Small delay so spinner renders before heavy PDF work
      await new Promise(r => setTimeout(r, 80));
      generateCompliancePDF(data);
    } catch (e) {
      console.error('PDF export error:', e);
    } finally {
      setLoading(false);
    }
  };

  if (variant === 'compact') {
    return (
      <button
        onClick={handleExport}
        disabled={loading}
        title="PDF Bericht herunterladen"
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#9CA3AF] bg-[#111827] border border-[#1F2937] rounded-md hover:bg-[#1F2937] hover:border-slate-300 disabled:opacity-50 transition-colors"
      >
        {loading
          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
          : <FileDown className="w-3.5 h-3.5" />
        }
        {loading ? 'Erstelle PDF…' : 'PDF Export'}
      </button>
    );
  }

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 text-white rounded-md text-sm font-semibold hover:bg-[#0A0F1E] disabled:opacity-50 transition-colors"
    >
      {loading
        ? <Loader2 className="w-4 h-4 animate-spin" />
        : <FileDown className="w-4 h-4" />
      }
      {loading ? 'Erstelle PDF-Bericht…' : 'PDF Bericht herunterladen'}
    </button>
  );
}
