'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function CommunityPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard');
  }, [router]);

  return (
    <div className="container page">
      <div className="loading-container">
        <div className="loading-spinner" />
      </div>
    </div>
  );
}
