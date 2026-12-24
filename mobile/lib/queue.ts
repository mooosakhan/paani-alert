import { useSyncExternalStore } from "react";
import { ApiError, api, canRetry, uploadPhoto } from "./api";
import { load, save } from "./cache";
import { dropPhoto, photoUri } from "./photo-file";

// Internet na ho to mukammal kiya hua kaam yahan rukta hai aur khud chala jata hai.
export type Waiting = { jobId: string; owner: string; title: string; place: string; photo: string | null; photoId: string | null; answerText: string | null };

let list: Waiting[] = [];
let problems: { jobId: string; title: string; message: string }[] = [];
let snapshot = { list, problems };
const listeners = new Set<() => void>();
const changed = () => {
  snapshot = { list, problems };
  listeners.forEach((l) => l());
};
const ready = load<Waiting[]>("queue").then((saved) => {
  list = [...(saved ?? []), ...list];
  changed();
});

export const useQueue = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => snapshot, () => snapshot);
export function dismissProblem(jobId: string) {
  problems = problems.filter((p) => p.jobId !== jobId);
  changed();
}

async function update(next: Waiting[]) {
  list = next;
  changed();
  await save("queue", list);
}
export async function addToQueue(item: Waiting) {
  await ready;
  await update([...list.filter((w) => w.jobId !== item.jobId), item]);
}

async function sendOne(item: Waiting) {
  let photoId = item.photoId;
  if (item.photo && !photoId) {
    photoId = await uploadPhoto(photoUri(item.photo));
    await update(list.map((w) => (w.jobId === item.jobId ? { ...w, photoId } : w))); // agli dafa photo dobara na jaye
  }
  await api("POST", `/tech/jobs/${item.jobId}/resolve`, item.answerText ? { answerText: item.answerText } : { photoId });
}

let running = false;
let again = false; // chalte hue koi naya kaam aa gaya
// true: kuch chala gaya, list taza karo. owner: aik phone par doosra banda sign in ho to pehle wale ka kaam us ke naam se na jaye.
export async function sendQueue(owner: string): Promise<boolean> {
  await ready;
  if (running) {
    again = true;
    return false;
  }
  running = true;
  let sent = false;
  try {
    for (const item of list.filter((w) => w.owner === owner)) {
      try {
        await sendOne(item).catch((e) => {
          if (!(e instanceof ApiError && e.code === "photo_gone") || !item.photo) throw e;
          return sendOne({ ...item, photoId: null }); // server ne purani photo saaf kar di thi
        });
      } catch (e) {
        if (canRetry(e) || (e as ApiError).status === 401) break; // abhi nahi, baad mein
        problems = [...problems, { jobId: item.jobId, title: item.title, message: (e as Error).message }];
      }
      sent = true;
      if (item.photo) dropPhoto(item.photo);
      await update(list.filter((w) => w.jobId !== item.jobId));
    }
  } finally {
    running = false;
  }
  if (again) {
    again = false;
    sent = (await sendQueue(owner)) || sent;
  }
  return sent;
}
