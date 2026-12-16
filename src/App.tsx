import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  FolderKanban,
  UploadCloud,
  Wrench,
  Copy,
  FileCheck2,
  LogOut,
  Cloud,
  HardDrive,
  LayoutGrid,
  Briefcase,
} from 'lucide-react';
import type { SavedFormRecord } from './types/pssp';
import type { ConsultantToolMeta } from './data/consultantTools';
import { CS_LOGO_LIGHT } from './data/csBrand';
import {
  deleteFormFromLibrary,
  listSavedForms,
  saveFormToLibrary,
  type LibrarySyncStatus,
} from './utils/libraryStore';
import { signOutUser, subscribeToAuthState } from './utils/firebase';
import { LoginScreen } from './components/LoginScreen';
import { WorkspaceHome } from './components/WorkspaceHome';
import { ConsultantToolFrame } from './components/ConsultantToolFrame';
import { IntakePanel } from './components/IntakePanel';
import { LibraryView } from './components/LibraryView';
import { FormEditor } from './components/FormEditor';
import { CheckExportPanel, CloneFormPanel } from './components/CloneAndCheckPanels';

type ActiveSection = 'home' | 'formbuilder' | 'tools';
type FormBuilderView = 'intake' | 'editor' | 'clone' | 'check' | 'library';

export default function App() {
  const isEmbeddedInWorkspace = typeof window !== 'undefined' && window.self !== window.top;
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [section, setSection] = useState<ActiveSection>(isEmbeddedInWorkspace ? 'formbuilder' : 'home');
  const [formView, setFormView] = useState<FormBuilderView>('intake');
  const [activeToolId, setActiveToolId] = useState<ConsultantToolMeta['id']>('proqa');
  const [library, setLibrary] = useState<SavedFormRecord[]>([]);
  const [syncStatus, setSyncStatus] = useState<LibrarySyncStatus>('local');
  const [activeForm, setActiveForm] = useState<SavedFormRecord | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  async function refreshLibrary() {
    const result = await listSavedForms();
    setLibrary(result.forms);
    setSyncStatus(result.syncStatus);
  }

  useEffect(() => {
    if (user) {
      refreshLibrary();
    } else {
      setLibrary([]);
      setActiveForm(null);
      setSection(isEmbeddedInWorkspace ? 'formbuilder' : 'home');
      setFormView('intake');
    }
  }, [user]);

  async function handleFormReady(record: SavedFormRecord) {
    setActiveForm(record);
    const status = await saveFormToLibrary(record);
    setSyncStatus(status);
    await refreshLibrary();
    setSection('formbuilder');
    setFormView('editor');
  }

  async function handleSaveToLibrary(record: SavedFormRecord) {
    const status = await saveFormToLibrary(record);
    setSyncStatus(status);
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

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F6F6] flex items-center justify-center">
        <div className="text-sm text-[#666666]">Loading workspace...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const topNavBtnClass = (active: boolean) =>
    `cs-font-sub inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[15px] leading-tight border transition shrink-0 ${
      active
        ? 'bg-[#ED591F] border-[#ED591F] text-white font-bold'
        : 'bg-white border-[#CFCFCF] text-[#151515] hover:border-[#ED591F]'
    }`;

  const subNavBtnClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition shrink-0 ${
      active
        ? 'bg-[#151515] text-white'
        : 'bg-white border border-[#CFCFCF] text-[#333333] hover:border-[#ED591F]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F6] text-[#151515]">
      {/* Official CentralSquare Professional Services Workspace Header */}
      <header className="bg-white border-b border-[#CFCFCF] border-t-[3px] border-t-[#ED591F] sticky top-0 z-20 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
        {!isEmbeddedInWorkspace && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setSection('home')}
            className="flex flex-col items-start gap-1 text-left"
          >
            <img
              src={CS_LOGO_LIGHT}
              alt="CentralSquare Technologies"
              className="h-7 w-auto block"
            />
            <div className="flex items-center gap-2">
              <span className="cs-font-sub text-[11px] tracking-[0.08em] uppercase text-[#666666] leading-none">
                Professional Services Workspace
              </span>
              <span
                title={
                  syncStatus === 'cloud'
                    ? 'Shared team library is synced to Cloud Firestore'
                    : 'Using local browser storage (enable Firestore in Firebase Console to sync across computers)'
                }
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                  syncStatus === 'cloud'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {syncStatus === 'cloud' ? (
                  <>
                    <Cloud className="w-3 h-3" /> Team Cloud
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3 h-3" /> Local Cache
                  </>
                )}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2 overflow-x-auto">
            <nav className="flex items-center gap-1.5">
              <button
                onClick={() => setSection('home')}
                className={topNavBtnClass(section === 'home')}
              >
                <LayoutGrid className="w-4 h-4" />
                Workspace Home
              </button>
              <button
                onClick={() => setSection('formbuilder')}
                className={topNavBtnClass(section === 'formbuilder')}
              >
                <Wrench className="w-4 h-4" />
                Custom Form Builder
              </button>
              <button
                onClick={() => setSection('tools')}
                className={topNavBtnClass(section === 'tools')}
              >
                <Briefcase className="w-4 h-4" />
                Consultant Tools
              </button>
            </nav>

            <div className="h-6 w-px bg-[#DFDFDF] mx-1 hidden sm:block" />

            <div className="flex items-center gap-2 shrink-0">
              <span
                className="text-xs text-[#666666] max-w-[160px] truncate hidden md:inline"
                title={user.email || ''}
              >
                {user.email}
              </span>
              <button
                onClick={() => signOutUser()}
                title="Sign Out"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium border border-[#CFCFCF] bg-white text-[#333333] hover:border-[#ED591F] hover:text-[#ED591F] transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
        )}

        {/* Form Builder Sub-Navigation Bar */}
        {section === 'formbuilder' && (
          <div className="bg-[#F9F9F9] border-t border-[#ECECEC]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
              <button
                onClick={() => setFormView('intake')}
                className={subNavBtnClass(formView === 'intake')}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Build from Form
              </button>
              <button
                onClick={() => activeForm && setFormView('editor')}
                disabled={!activeForm}
                className={`${subNavBtnClass(formView === 'editor')} disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                <Wrench className="w-3.5 h-3.5" />
                Editor
              </button>
              <button
                onClick={() => setFormView('clone')}
                className={subNavBtnClass(formView === 'clone')}
              >
                <Copy className="w-3.5 h-3.5" />
                Clone for Agency
              </button>
              <button
                onClick={() => setFormView('check')}
                className={subNavBtnClass(formView === 'check')}
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                Check Export
              </button>
              <button
                onClick={() => setFormView('library')}
                className={subNavBtnClass(formView === 'library')}
              >
                <FolderKanban className="w-3.5 h-3.5" />
                Saved Library ({library.length})
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {section === 'home' && (
          <WorkspaceHome
            savedFormCount={library.length}
            onOpenFormBuilder={(sub) => {
              setFormView(sub);
              setSection('formbuilder');
            }}
            onOpenConsultantTool={(toolId) => {
              setActiveToolId(toolId);
              setSection('tools');
            }}
          />
        )}

        {section === 'tools' && (
          <ConsultantToolFrame
            toolId={activeToolId}
            onSelectTool={(id) => setActiveToolId(id)}
            onBackHome={() => setSection('home')}
          />
        )}

        {section === 'formbuilder' && (
          <>
            {formView === 'intake' && <IntakePanel onFormReady={handleFormReady} />}
            {formView === 'clone' && <CloneFormPanel />}
            {formView === 'check' && <CheckExportPanel />}
            {formView === 'library' && (
              <LibraryView
                forms={library}
                onOpen={(rec) => {
                  setActiveForm(rec);
                  setFormView('editor');
                }}
                onDuplicate={handleDuplicate}
                onDelete={handleDelete}
                onImportLibrary={async (records) => {
                  for (const rec of records) {
                    if (rec?.id && rec?.dataJson) {
                      await saveFormToLibrary(rec);
                    }
                  }
                  await refreshLibrary();
                }}
                onNewForm={() => setFormView('intake')}
              />
            )}
            {formView === 'editor' && activeForm && (
              <FormEditor
                record={activeForm}
                onChange={(updated) => setActiveForm(updated)}
                onSaveToLibrary={handleSaveToLibrary}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
