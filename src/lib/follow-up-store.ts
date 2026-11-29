const STORAGE_KEY = "quoteflow:completed-follow-ups:v1";

type Listener = () => void;

const EMPTY: readonly string[] = Object.freeze([]);

let completedIds: readonly string[] = EMPTY;
let initialized = false;

const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((listener) => listener());
}

function initialize() {
  if (initialized || typeof window === "undefined") return;

  initialized = true;

  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");

    if (
      Array.isArray(stored) &&
      stored.every((id): id is string => typeof id === "string")
    ) {
      completedIds = [...new Set(stored)];
    }
  } catch {
    completedIds = EMPTY;
  }

  window.addEventListener("storage", handleStorage);
}

function handleStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY) return;

  try {
    const stored = JSON.parse(event.newValue ?? "[]");

    completedIds =
      Array.isArray(stored) &&
      stored.every((id): id is string => typeof id === "string")
        ? [...new Set(stored)]
        : EMPTY;
  } catch {
    completedIds = EMPTY;
  }

  notify();
}

export function subscribeToFollowUps(listener: Listener) {
  listeners.add(listener);
  initialize();

  return () => {
    listeners.delete(listener);
  };
}

export function getCompletedFollowUps() {
  initialize();
  return completedIds;
}

export function getServerCompletedFollowUps() {
  return EMPTY;
}

export function setFollowUpCompleted(id: string, completed: boolean) {
  initialize();

  const next = completed
    ? [...new Set([...completedIds, id])]
    : completedIds.filter((item) => item !== id);

  if (next.length === completedIds.length) return;

  completedIds = next;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Keep the current session functional if storage is unavailable.
  }

  notify();
}
