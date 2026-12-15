import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyC1o4Vdmi8VaAZN1hVmDXZRx6GkjCZOiAQ',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'pssp-form-builder.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'pssp-form-builder',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'pssp-form-builder.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '215843834222',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:215843834222:web:4284cd2ee1a6bbc9c9997f',
};

let appInstance: FirebaseApp | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (!appInstance) {
    appInstance = initializeApp(firebaseConfig);
  }
  return appInstance;
}

/**
 * Call Gemini 2.5 Flash through Firebase AI Logic (Gemini Developer API backend)
 * so every user on any computer gets shared OCR without entering a personal API key.
 */
export async function generateJsonWithFirebaseAI(
  prompt: string,
  fileBase64: string,
  mimeType: string
): Promise<string> {
  const app = getFirebaseApp();
  if (!app) {
    throw new Error('Firebase AI Logic is not configured yet.');
  }
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const model = getGenerativeModel(ai, {
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  });

  const result = await model.generateContent([
    prompt,
    {
      type: 'inlineData',
      inlineData: {
        data: fileBase64,
        mimeType,
      },
    },
  ]);

  return result.response.text();
}
