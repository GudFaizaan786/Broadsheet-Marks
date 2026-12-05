import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BookmarkCategory,
  BookmarkItem,
  CATEGORIES,
  CharacterSketchData,
  PASTEL_KEYS,
  PastelKey,
} from '../types/bookmark';
import { db, handleFirestoreError, OperationType } from './firebase';

function safeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `bm-${Date.now()}`;
}

function sanitizeBookmarkPayload(uid: string, item: BookmarkItem) {
  const category: BookmarkCategory = CATEGORIES.includes(item.category)
    ? item.category
    : 'Reading';
  const pastel: PastelKey = PASTEL_KEYS.includes(item.pastel)
    ? item.pastel
    : 'sage';

  let sketch: CharacterSketchData | undefined;
  if (item.sketch) {
    sketch = {
      characterLabel: (item.sketch.characterLabel || `Character sketch for ${item.domain}`).slice(0, 100),
      paths: Array.isArray(item.sketch.paths) ? item.sketch.paths.slice(0, 45) : [],
      circles: Array.isArray(item.sketch.circles) ? item.sketch.circles.slice(0, 24) : [],
    };
  }

  return {
    ownerId: uid,
    url: item.url.slice(0, 1000),
    domain: item.domain.slice(0, 200),
    title: (item.title || item.domain).slice(0, 80),
    note: (item.note || '').slice(0, 220),
    category,
    pastel,
    pinned: Boolean(item.pinned),
    visits: Math.max(0, Math.min(1000000, Math.floor(item.visits || 0))),
    ...(item.imageUrl ? { imageUrl: item.imageUrl.slice(0, 200) } : {}),
    ...(sketch ? { sketch } : {}),
  };
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.trim()) {
    return val;
  }
  return new Date().toISOString();
}

export async function ensureUserProfile(user: User): Promise<void> {
  const profilePath = `users/${user.uid}`;
  const profileRef = doc(db, 'users', user.uid);

  const email = (user.email || '').trim().slice(0, 254);
  const displayName = (
    user.displayName ||
    email.split('@')[0] ||
    'Reader'
  )
    .trim()
    .slice(0, 120);
  const photoUrl = user.photoURL ? user.photoURL.trim().slice(0, 500) : undefined;

  let existingSnap;
  try {
    existingSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(profileRef, {
        uid: user.uid,
        email,
        displayName,
        ...(photoUrl ? { photoUrl } : {}),
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }
  } else {
    try {
      await updateDoc(profileRef, {
        email,
        displayName,
        ...(photoUrl ? { photoUrl } : {}),
        lastLoginAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  }
}

export function subscribeUserBookmarks(
  uid: string,
  onData: (items: BookmarkItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const collectionPath = `users/${uid}/bookmarks`;
  const q = query(
    collection(db, 'users', uid, 'bookmarks'),
    where('ownerId', '==', uid),
    limit(150)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: BookmarkItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          url: String(data.url || ''),
          domain: String(data.domain || ''),
          title: String(data.title || ''),
          note: String(data.note || ''),
          category: CATEGORIES.includes(data.category) ? data.category : 'Reading',
          pastel: PASTEL_KEYS.includes(data.pastel) ? data.pastel : 'sage',
          pinned: Boolean(data.pinned),
          visits: typeof data.visits === 'number' ? data.visits : 0,
          createdAt: toIsoString(data.createdAt),
          lastVisitedAt: data.lastVisitedAt ? toIsoString(data.lastVisitedAt) : undefined,
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
          sketch: data.sketch as CharacterSketchData | undefined,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, collectionPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createBookmarkInFirestore(
  uid: string,
  item: BookmarkItem
): Promise<void> {
  const docId = safeId(item.id);
  const path = `users/${uid}/bookmarks/${docId}`;
  const payload = sanitizeBookmarkPayload(uid, item);

  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', docId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBookmarkInFirestore(
  uid: string,
  item: BookmarkItem
): Promise<void> {
  const docId = safeId(item.id);
  const path = `users/${uid}/bookmarks/${docId}`;
  const payload = sanitizeBookmarkPayload(uid, item);

  const updateFields: Record<string, unknown> = {
    url: payload.url,
    domain: payload.domain,
    title: payload.title,
    note: payload.note,
    category: payload.category,
    pastel: payload.pastel,
    pinned: payload.pinned,
    updatedAt: serverTimestamp(),
  };

  if (payload.imageUrl !== undefined) {
    updateFields.imageUrl = payload.imageUrl;
  } else {
    updateFields.imageUrl = deleteField();
  }
  if (payload.sketch !== undefined) {
    updateFields.sketch = payload.sketch;
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'bookmarks', docId), updateFields);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordBookmarkVisitInFirestore(
  uid: string,
  bookmarkId: string
): Promise<void> {
  const docId = safeId(bookmarkId);
  const path = `users/${uid}/bookmarks/${docId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'bookmarks', docId), {
      visits: increment(1),
      lastVisitedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookmarkInFirestore(
  uid: string,
  bookmarkId: string
): Promise<void> {
  const docId = safeId(bookmarkId);
  const path = `users/${uid}/bookmarks/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterBookmarksInFirestore(
  uid: string,
  starters: BookmarkItem[]
): Promise<void> {
  const batchPath = `users/${uid}/bookmarks`;
  const batch = writeBatch(db);
  for (const item of starters.slice(0, 10)) {
    const docId = safeId(item.id);
    const payload = sanitizeBookmarkPayload(uid, item);
    batch.set(doc(db, 'users', uid, 'bookmarks', docId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, batchPath);
  }
}
