import { openDB } from 'idb';
import type { ResumeData } from '../core';

const DB = 'biodata-pwa';
const CURRENT_KEY = 'biodata-current-v1';
const TEMPLATE_KEY = 'biodata-template-v1';

async function db() {
  return openDB(DB, 1, {
    upgrade(d) {
      if (!d.objectStoreNames.contains('drafts')) d.createObjectStore('drafts', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('custom')) d.createObjectStore('custom', { keyPath: 'id' });
    },
  });
}

export interface Draft { id: string; name: string; templateId: string; data: ResumeData; updatedAt: number; }

export async function saveDraft(d: Draft) { const x = await db(); await x.put('drafts', d); }
export async function listDrafts(): Promise<Draft[]> {
  try { const x = await db(); const all = await x.getAll('drafts'); return (all as Draft[]).sort((a, b) => b.updatedAt - a.updatedAt); }
  catch { return []; }
}
export async function deleteDraft(id: string) { const x = await db(); await x.delete('drafts', id); }

// autosave current (localStorage for speed + idb mirror)
export function autosaveCurrent(data: ResumeData, templateId: string) {
  try {
    localStorage.setItem(CURRENT_KEY, JSON.stringify({ data, templateId, t: Date.now() }));
    localStorage.setItem(TEMPLATE_KEY, templateId);
  } catch { /* quota */}
}
export function loadCurrent(): { data: ResumeData | null; templateId: string | null } {
  try {
    const raw = localStorage.getItem(CURRENT_KEY);
    if (!raw) return { data: null, templateId: localStorage.getItem(TEMPLATE_KEY) };
    const p = JSON.parse(raw);
    return { data: p.data as ResumeData, templateId: p.templateId };
  } catch { return { data: null, templateId: null }; }
}
export function clearCurrent() { try { localStorage.removeItem(CURRENT_KEY); } catch {} }

// custom templates
export async function saveCustomTemplate(t: any) { const x = await db(); await x.put('custom', t); }
export async function listCustomTemplates(): Promise<any[]> {
  try { const x = await db(); return await x.getAll('custom'); } catch { return []; }
}
export async function deleteCustomTemplate(id: string) { const x = await db(); await x.delete('custom', id); }
