'use client';

import { useSyncUser } from '@/hooks/useSyncUser';

export default function UserSync() {
  useSyncUser();
  return null;
}
