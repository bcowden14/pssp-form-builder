import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Copy,
  FileCheck2,
  FolderKanban,
  Search,
  UploadCloud,
  Wrench,
} from 'lucide-react';
import { CONSULTANT_TOOLS, type ConsultantToolMeta } from '../data/consultantTools';

interface WorkspaceHomeProps {
  savedFormCount: number;
  onOpenFormBuilder: (subView: 'intake' | 'clone' | 'check' | 'library') => void;
  onOpenConsultantTool: (toolId: ConsultantToolMeta['id']) => void;
}

export function WorkspaceHome({
  savedFormCount,
  onOpenFormBuilder,
  onOpenConsultantTool,
}: WorkspaceHomeProps) {
  const [search, setSearch] = useState('');

  const q = search.trim().toLowerCase();
  const filteredTools = CONSULTANT_TOOLS.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      {/* Hero / Featured Custom Form Builder */}
      <section className="bg-white border border-[#CFCFCF] border-l-[4px] border-l-[#ED591F] rounded-lg p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#ED591F]">
              <Wrench className="w-3.5 h-3.5" />
              Featured Workspace Tool • Schema v219
            </div>
            <h1 className="cs-font-header text-2xl sm:text-[28px] uppercase tracking-wide text-[#151515] leading-tight">
              Pro Suite Custom Form &amp; Module Builder
            </h1>
            <p className="text-sm text-[#4A4A4A] leading-relaxed">
              Convert agency PDFs, scans, Word documents, and Excel sheets into import-ready Public Safety Suite Pro custom forms and custom modules with visual field positioning, AI OCR, and a shared team library.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={() => onOpenFormBuilder('intake')}
              className="cs-font-sub inline-flex items-center gap-2 px-4 py-2.5 rounded bg-[#ED591F] hover:bg-[#D64B14] text-white text-sm font-bold transition"
            >
              <UploadCloud className="w-4 h-4" />
              Build from Form
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onOpenFormBuilder('library')}
              className="cs-font-sub inline-flex items-center gap-2 px-3.5 py-2.5 rounded bg-white border border-[#CFCFCF] hover:border-[#ED591F] text-[#151515] text-sm font-semibold transition"
            >
              <FolderKanban className="w-4 h-4 text-[#ED591F]" />
              Saved Library ({savedFormCount})
            </button>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-[#ECECEC] flex flex-wrap gap-2">
          <button
            onClick={() => onOpenFormBuilder('clone')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[#F6F6F6] hover:bg-[#ECECEC] text-[#333333] border border-[#DFDFDF] transition"
          >
            <Copy className="w-3.5 h-3.5 text-[#0A65E6]" />
            Clone Existing Export for Agency
          </button>
          <button
            onClick={() => onOpenFormBuilder('check')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[#F6F6F6] hover:bg-[#ECECEC] text-[#333333] border border-[#DFDFDF] transition"
          >
            <FileCheck2 className="w-3.5 h-3.5 text-emerald-700" />
            Check PSSP Export (.zip)
          </button>
          <button
            onClick={() => onOpenConsultantTool('doclib')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[#F6F6F6] hover:bg-[#ECECEC] text-[#333333] border border-[#DFDFDF] transition"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#ED591F]" />
            Document Library (22 Guides)
          </button>
        </div>
      </section>

      {/* Consultant Tools Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="cs-font-header text-xl uppercase tracking-wide text-[#151515]">
              Consultant Tools
            </h2>
            <p className="text-xs text-[#666666]">
              All 9 Public Safety Suite Pro implementation utilities and reference guides.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tools..."
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-[#CFCFCF] rounded focus:outline-none focus:border-[#ED591F]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => onOpenConsultantTool(tool.id)}
              className="group text-left bg-white border border-[#CFCFCF] hover:border-[#ED591F] rounded-lg p-5 shadow-xs hover:shadow-sm transition flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
                    {tool.category}
                  </span>
                  {tool.status === 'beta' && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-blue-50 text-[#0A65E6] border border-blue-200">
                      Beta
                    </span>
                  )}
                </div>
                <h3 className="cs-font-sub text-base font-bold text-[#151515] group-hover:text-[#ED591F] transition">
                  {tool.title}
                </h3>
                <p className="text-xs text-[#555555] leading-relaxed">
                  {tool.description}
                </p>
              </div>

              <div className="pt-2 border-t border-[#F0F0F0] flex items-center justify-between text-xs font-semibold text-[#ED591F]">
                <span>Open Tool</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
