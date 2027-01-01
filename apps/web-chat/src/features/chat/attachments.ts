import type { Attachment } from "./conversations";

/** Only these can be opened: an HTML or SVG file would run as part of the app. */
const VIEWABLE = /^(application\/pdf|image\/(png|jpeg|gif|webp))$/;

// In memory only: after a reload, a message keeps the name of its file.
const urls = new Map<string, string>();

export function attach(file: File): Attachment {
  const id = crypto.randomUUID();
  if (VIEWABLE.test(file.type)) urls.set(id, URL.createObjectURL(file));
  return { id, name: file.name };
}

export const urlOf = (id: string) => urls.get(id);
