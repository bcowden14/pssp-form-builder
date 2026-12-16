import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { CONSULTANT_TOOLS, type ConsultantToolMeta } from '../data/consultantTools';

interface ConsultantToolFrameProps {
  toolId: ConsultantToolMeta['id'];
  onSelectTool: (toolId: ConsultantToolMeta['id']) => void;
  onBackHome: () => void;
}

export function ConsultantToolFrame({
  toolId,
  onSelectTool,
  onBackHome,
}: ConsultantToolFrameProps) {
  const [frameHeight, setFrameHeight] = useState(900);
  const currentTool = CONSULTANT_TOOLS.find((t) => t.id === toolId) || CONSULTANT_TOOLS[0];
  const src = `./consultant-tools/index.html?embed=${encodeURIComponent(toolId)}`;

  useEffect(() => {
    setFrameHeight(900);
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { cstEmbed?: string; height?: number } | null;
      if (data && data.cstEmbed === toolId && typeof data.height === 'number' && data.height > 200) {
        setFrameHeight(Math.max(820, data.height + 40));
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [toolId]);

  return (
    <div className="space-y-3">
      {/* Compact Tool Switcher Bar */}
      <div className="bg-white border border-[#CFCFCF] rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-[#F6F6F6] hover:bg-[#ECECEC] border border-[#CFCFCF] text-[#151515] shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Workspace
          </button>
          <div className="h-4 w-px bg-[#DFDFDF] shrink-0" />
          <div className="flex items-center gap-1 overflow-x-auto">
            {CONSULTANT_TOOLS.map((t) => {
              const active = t.id === toolId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTool(t.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition shrink-0 ${
                    active
                      ? 'bg-[#ED591F] text-white font-semibold'
                      : 'text-[#333333] hover:bg-[#F3F3F3]'
                  }`}
                >
                  {t.shortTitle}
                </button>
              );
            })}
          </div>
        </div>

        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          title="Open in new tab"
          className="inline-flex items-center gap-1 text-xs text-[#666666] hover:text-[#ED591F] shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Pop out</span>
        </a>
      </div>

      {/* Embedded Consultant Tool (blends seamlessly into #F6F6F6 workspace) */}
      <div className="w-full">
        <iframe
          key={toolId}
          src={src}
          title={currentTool.title}
          style={{ width: '100%', height: `${frameHeight}px`, border: 'none', display: 'block', background: '#F6F6F6' }}
        />
      </div>
    </div>
  );
}
