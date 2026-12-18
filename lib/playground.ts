import playgroundData from '@/data/playground.json';

export interface PlaygroundItem {
  id: string;
  title: string;
  desc: string;
  sample?: string;
}

export const getAllPlaygroundItems = (): PlaygroundItem[] => {
  return playgroundData as PlaygroundItem[];
};

export const getPlaygroundItemById = (id: string): PlaygroundItem | undefined => {
  return (playgroundData as PlaygroundItem[]).find((p) => p.id === id);
};
