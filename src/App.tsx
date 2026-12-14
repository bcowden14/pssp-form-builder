import { useEffect, useState } from 'react';
import {
  Shield,
  FolderKanban,
  UploadCloud,
  Wrench,
  Copy,
  FileCheck2,
} from 'lucide-react';
import type { SavedFormRecord } from './types/pssp';
import {
  deleteFormFromLibrary,
  listSavedForms,
  saveFormToLibrary,
} from './utils/libraryStore';
import { IntakePanel } from './components/IntakePanel';
import { LibraryView } from './components/LibraryView';
import { FormEditor } from './components/FormEditor';
import { CheckExportPanel, CloneFormPanel } from './components/CloneAndCheckPanels';

type ActiveView = 'intake' | 'editor' | 'clone' | 'check' | 'library';

export default function App() {
  const [view, setView] = useState<ActiveView>('intake');
  const [library, setLibrary] = useState<SavedFormRecord[]>([]);
  const [activeForm, setActiveForm] = useState<SavedFormRecord | null>(null);

  async function refreshLibrary() {
    const items = await listSavedForms();
    setLibrary(items);
  }

  useEffect(() => {
    refreshLibrary();
  }, []);

  async function handleFormReady(record: SavedFormRecord) {
    setActiveForm(record);
    await saveFormToLibrary(record);
    await refreshLibrary();
    setView('editor');
  }

  async function handleSaveToLibrary(record: SavedFormRecord) {
    await saveFormToLibrary(record);
    await refreshLibrary();
  }

  async function handleDuplicate(record: SavedFormRecord) {
    const copy: SavedFormRecord = {
      ...structuredClone(record),
      id: crypto.randomUUID(),
      name: `${record.name} (Copy)`,
      updatedAt: new Date().toISOString(),
    };
    copy.dataJson.custom_form_type.name = copy.name;
    await saveFormToLibrary(copy);
    await refreshLibrary();
  }

  async function handleDelete(id: string) {
    await deleteFormFromLibrary(id);
    if (activeForm?.id === id) {
      setActiveForm(null);
    }
    await refreshLibrary();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F6] text-[#151515]">
      {/* CentralSquare Branded Top Navigation */}
      <header className="bg-[#151515] text-white border-b border-[#333333] sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#ED591F] flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="font-semibold text-sm leading-tight">
                Pro Suite Custom Form Builder
              </div>
              <div className="text-[11px] text-slate-400 leading-tight">
                CentralSquare Professional Services | Schema v219
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto">
            <button
              onClick={() => setView('intake')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition shrink-0 ${
                view === 'intake'
                  ? 'bg-[#0A65E6] text-white'
                  : 'text-slate-300 hover:bg-[#333333]'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              Build from Form
            </button>
            <button
              onClick={() => activeForm && setView('editor')}
              disabled={!activeForm}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition disabled:opacity-40 shrink-0 ${
                view === 'editor'
                  ? 'bg-[#0A65E6] text-white'
                  : 'text-slate-300 hover:bg-[#333333]'
              }`}
            >
              <Wrench className="w-4 h-4" />
              Editor
            </button>
            <button
              onClick={() => setView('clone')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition shrink-0 ${
                view === 'clone'
                  ? 'bg-[#0A65E6] text-white'
                  : 'text-slate-300 hover:bg-[#333333]'
              }`}
            >
              <Copy className="w-4 h-4" />
              Clone for Agency
            </button>
            <button
              onClick={() => setView('check')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition shrink-0 ${
                view === 'check'
                  ? 'bg-[#0A65E6] text-white'
                  : 'text-slate-300 hover:bg-[#333333]'
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
              Check Export
            </button>
            <button
              onClick={() => setView('library')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition shrink-0 ${
                view === 'library'
                  ? 'bg-[#0A65E6] text-white'
                  : 'text-slate-300 hover:bg-[#333333]'
              }`}
            >
              <FolderKanban className="w-4 h-4" />
              Saved Library
              <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-[#333333] text-slate-200">
                {library.length}
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {view === 'intake' && <IntakePanel onFormReady={handleFormReady} />}
        {view === 'clone' && <CloneFormPanel />}
        {view === 'check' && <CheckExportPanel />}
        {view === 'library' && (
          <LibraryView
            forms={library}
            onOpen={(rec) => {
              setActiveForm(rec);
              setView('editor');
            }}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            onNewForm={() => setView('intake')}
          />
        )}
        {view === 'editor' && activeForm && (
          <FormEditor
            record={activeForm}
            onChange={(updated) => setActiveForm(updated)}
            onSaveToLibrary={handleSaveToLibrary}
          />
        )}
      </main>
    </div>
  );
}
