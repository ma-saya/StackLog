import { Log, WeeklyStats } from '@/types';

export const MOCK_LOGS: Log[] = [
  {
    id: '1',
    date: '2026-02-15',
    did: 'React コンポーネント設計',
    learned: 'Compound Component パターンで柔軟なUI構築ができるようになった。',
    next: 'Tabs コンポーネントの実装',
    minutes: 90,
    category: 'React',
    tags: ['design-system', 'ui', 'patterns'],
    createdAt: '2026-02-15T10:00:00Z',
  },
  {
    id: '2',
    date: '2026-02-15',
    did: '英単語帳',
    learned: '技術記事によく出る単語50個を覚えた。',
    minutes: 30,
    category: '英語',
    tags: ['vocabulary', 'daily'],
    createdAt: '2026-02-15T19:00:00Z',
  },
  {
    id: '3',
    date: '2026-02-14',
    did: 'AWS Lambda セットアップ',
    learned: 'メモリとタイムアウト設定のベストプラクティスを学んだ。',
    minutes: 45,
    category: 'AWS',
    tags: ['serverless', 'lambda'],
    createdAt: '2026-02-14T14:30:00Z',
  },
  {
    id: '4',
    date: '2026-02-13',
    did: 'TypeScript ジェネリクス',
    minutes: 60,
    category: 'TypeScript',
    tags: ['generics', 'types'],
    createdAt: '2026-02-13T09:00:00Z',
  },
   {
    id: '5',
    date: '2026-02-12',
    did: 'プルリクのレビュー',
    minutes: 20,
    category: 'その他',
    tags: ['work', 'review'],
    createdAt: '2026-02-12T11:00:00Z',
  }
];

export const MOCK_WEEKLY_STATS: WeeklyStats = {
  week: '2026-W07',
  totalMinutes: 245,
  daysLogged: 4,
  categoryStats: {
    React: 90,
    英語: 30,
    AWS: 45,
    TypeScript: 60,
    その他: 20,
    資格: 0
  }
};
