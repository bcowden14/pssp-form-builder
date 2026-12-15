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
} from 'lucide-react';
import type { SavedFormRecord } from './types/pssp';
import { CS_LOGO_LIGHT } from './data/csBrand';
import {
  deleteFormFromLibrary,
  listSavedForms,
  saveFormToLibrary,
  type LibrarySyncStatus,
} from './utils/libraryStore';
import { signOutUser, subscribeToAuthState } from './utils/firebase';
import { LoginScreen } from './components/LoginScreen';
import { IntakePanel } from './components/IntakePanel';
import { LibraryView } from './components/LibraryView';
import { FormEditor } from './components/FormEditor';
import { CheckExportPanel, CloneFormPanel } from './components/CloneAndCheckPanels';

type ActiveView = 'intake' | 'editor' | 'clone' | 'check' | 'library';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<ActiveView>('intake');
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
      setView('intake');
    }
  }, [user]);

  async function handleFormReady(record: SavedFormRecord) {
    setActiveForm(record);
    const status = await saveFormToLibrary(record);
    setSyncStatus(status);
    await refreshLibrary();
    setView('editor');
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

  const navBtnClass = (active: boolean) =>
    `cs-font-sub inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[15px] leading-tight border transition shrink-0 ${
      active
        ? 'bg-[#ED591F] border-[#ED591F] text-white font-bold'
        : 'bg-white border-[#CFCFCF] text-[#151515] hover:border-[#ED591F]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F6] text-[#151515]">
      {/* Official CentralSquare Professional Services Workspace Header */}
      <header className="bg-white border-b border-[#CFCFCF] border-t-[3px] border-t-[#ED591F] sticky top-0 z-20 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col items-start gap-1">
            <img
              src={CS_LOGO_LIGHT}
              alt="CentralSquare Technologies"
              className="h-7 w-auto block"
            />
            <div className="flex items-center gap-2">
              <span className="cs-font-sub text-[11px] tracking-[0.08em] uppercase text-[#666666] leading-none">
                Professional Services Workspace • Pro Suite Custom Form Builder (Schema v219)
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
          </div>

          <div className="flex items-center gap-2 overflow-x-auto">
            <nav className="flex items-center gap-1.5">
              <button
                onClick={() => setView('intake')}
                className={navBtnClass(view === 'intake')}
              >
                <UploadCloud className="w-4 h-4" />
                Build from Form
              </button>
              <button
                onClick={() => activeForm && setView('editor')}
                disabled={!activeForm}
                className={`${navBtnClass(view === 'editor')} disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                <Wrench className="w-4 h-4" />
                Editor
              </button>
              <button
                onClick={() => setView('clone')}
                className={navBtnClass(view === 'clone')}
              >
                <Copy className="w-4 h-4" />
                Clone for Agency
              </button>
              <button
                onClick={() => setView('check')}
                className={navBtnClass(view === 'check')}
              >
                <FileCheck2 className="w-4 h-4" />
                Check Export
              </button>
              <button
                onClick={() => setView('library')}
                className={navBtnClass(view === 'library')}
              >
                <FolderKanban className="w-4 h-4" />
                Saved Library
                <span
                  className={`ml-0.5 px-1.5 py-0.5 text-[11px] rounded ${
                    view === 'library'
                      ? 'bg-white/20 text-white'
                      : 'bg-[#ECECEC] text-[#333333]'
                  }`}
                >
                  {library.length}
                </span>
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
            onImportLibrary={async (records) => {
              for (const rec of records) {
                if (rec?.id && rec?.dataJson) {
                  await saveFormToLibrary(rec);
                }
              }
              await refreshLibrary();
            }}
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
