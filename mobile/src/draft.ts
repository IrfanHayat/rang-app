export type DraftKind = 'post' | 'story' | 'reel';

type Draft = {
  mediaUrl: string;
  kind: DraftKind;
  label: string;
};

let draft: Draft = { mediaUrl: '', kind: 'post', label: '' };

export function setDraft(next: Draft) {
  draft = next;
}

export function getDraft() {
  return draft;
}
