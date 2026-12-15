import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import type { SavedFormRecord } from '../types/pssp';
import { getFirebaseAuth, getFirebaseDb } from './firebase';

const DB_NAME = 'pssp_custom_form_library_db';
const STORE_NAME = 'forms';
const DB_VERSION = 1;
const FIRESTORE_COLLECTION = 'shared_forms';
const CHUNK_SIZE = 600_000;

export type LibrarySyncStatus = 'cloud' | 'local';

interface FirestoreFormDoc {
  id: string;
  name: string;
  kind: SavedFormRecord['kind'];
  moduleName: string;
  formTypeLabel: string;
  updatedAt: string;
  sourceType: SavedFormRecord['sourceType'];
  dataJsonStr: string;
  templateFileName: string | null;
  templateFileType: SavedFormRecord['templateFileType'];
  templateBase64: string | null;
  templateChunkCount: number;
  previewImageBase64: string | null;
  documentPreviewText: string | null;
  fieldBoxesJson: string | null;
  templateSubtagBindingsJson: string | null;
  notes: string | null;
  updatedByUid: string | null;
  updatedByEmail: string | null;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function listLocalForms(): Promise<SavedFormRecord[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as SavedFormRecord[]) || [];
        items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function saveLocalForm(record: SavedFormRecord): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore local cache write errors
  }
}

async function deleteLocalForm(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore local cache delete errors
  }
}

function canUseFirestore(): boolean {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  return Boolean(db && auth?.currentUser);
}

export async function listSavedForms(): Promise<{
  forms: SavedFormRecord[];
  syncStatus: LibrarySyncStatus;
  syncError?: string;
}> {
  if (!canUseFirestore()) {
    return { forms: await listLocalForms(), syncStatus: 'local' };
  }

  try {
    const db = getFirebaseDb()!;
    const q = query(collection(db, FIRESTORE_COLLECTION), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);

    const forms: SavedFormRecord[] = [];
    for (const docSnap of snap.docs) {
      const data = docSnap.data() as FirestoreFormDoc;
      let templateBase64 = data.templateBase64 ?? null;

      if (!templateBase64 && data.templateChunkCount > 0) {
        const chunksSnap = await getDocs(
          query(collection(db, FIRESTORE_COLLECTION, docSnap.id, 'chunks'), orderBy('index', 'asc'))
        );
        templateBase64 = chunksSnap.docs.map((c) => (c.data().data as string) || '').join('');
      }

      const record: SavedFormRecord = {
        id: data.id || docSnap.id,
        name: data.name,
        kind: data.kind,
        moduleName: data.moduleName,
        formTypeLabel: data.formTypeLabel,
        updatedAt: data.updatedAt,
        sourceType: data.sourceType,
        dataJson: JSON.parse(data.dataJsonStr),
        templateFileName: data.templateFileName ?? null,
        templateFileType: data.templateFileType ?? null,
        templateBase64,
        previewImageBase64: data.previewImageBase64 ?? null,
        documentPreviewText: data.documentPreviewText ?? null,
        fieldBoxes: data.fieldBoxesJson ? JSON.parse(data.fieldBoxesJson) : undefined,
        templateSubtagBindings: data.templateSubtagBindingsJson
          ? JSON.parse(data.templateSubtagBindingsJson)
          : undefined,
        notes: data.notes ?? undefined,
      };
      forms.push(record);
      await saveLocalForm(record);
    }

    return { forms, syncStatus: 'cloud' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to reach Cloud Firestore.';
    return {
      forms: await listLocalForms(),
      syncStatus: 'local',
      syncError: msg,
    };
  }
}

export async function saveFormToLibrary(record: SavedFormRecord): Promise<LibrarySyncStatus> {
  await saveLocalForm(record);

  if (!canUseFirestore()) {
    return 'local';
  }

  try {
    const db = getFirebaseDb()!;
    const user = getFirebaseAuth()?.currentUser;
    const rawTemplate = record.templateBase64 || null;
    const needsChunking = Boolean(rawTemplate && rawTemplate.length > CHUNK_SIZE);

    const chunks: string[] = [];
    if (needsChunking && rawTemplate) {
      for (let i = 0; i < rawTemplate.length; i += CHUNK_SIZE) {
        chunks.push(rawTemplate.slice(i, i + CHUNK_SIZE));
      }
    }

    const payload: FirestoreFormDoc = {
      id: record.id,
      name: record.name,
      kind: record.kind,
      moduleName: record.moduleName,
      formTypeLabel: record.formTypeLabel,
      updatedAt: record.updatedAt || new Date().toISOString(),
      sourceType: record.sourceType,
      dataJsonStr: JSON.stringify(record.dataJson),
      templateFileName: record.templateFileName ?? null,
      templateFileType: record.templateFileType ?? null,
      templateBase64: needsChunking ? null : rawTemplate,
      templateChunkCount: chunks.length,
      previewImageBase64:
        record.previewImageBase64 && record.previewImageBase64.length <= 150_000
          ? record.previewImageBase64
          : null,
      documentPreviewText: record.documentPreviewText ?? null,
      fieldBoxesJson: record.fieldBoxes ? JSON.stringify(record.fieldBoxes) : null,
      templateSubtagBindingsJson: record.templateSubtagBindings
        ? JSON.stringify(record.templateSubtagBindings)
        : null,
      notes: record.notes ?? null,
      updatedByUid: user?.uid ?? null,
      updatedByEmail: user?.email ?? null,
    };

    const formRef = doc(db, FIRESTORE_COLLECTION, record.id);
    await setDoc(formRef, payload);

    if (chunks.length > 0) {
      const batch = writeBatch(db);
      chunks.forEach((data, index) => {
        const chunkRef = doc(db, FIRESTORE_COLLECTION, record.id, 'chunks', String(index));
        batch.set(chunkRef, { index, data });
      });
      await batch.commit();
    }

    return 'cloud';
  } catch {
    return 'local';
  }
}

export async function deleteFormFromLibrary(id: string): Promise<void> {
  await deleteLocalForm(id);

  if (!canUseFirestore()) return;

  try {
    const db = getFirebaseDb()!;
    const chunksSnap = await getDocs(collection(db, FIRESTORE_COLLECTION, id, 'chunks'));
    if (!chunksSnap.empty) {
      const batch = writeBatch(db);
      chunksSnap.docs.forEach((c) => batch.delete(c.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, FIRESTORE_COLLECTION, id));
  } catch {
    // Local copy already removed
  }
}
