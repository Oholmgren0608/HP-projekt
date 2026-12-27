import type { ForumPost } from "@/lib/forum";

export type PostNode = ForumPost & { children: PostNode[] };

/**
 * Trådens inlägg som ett träd; föräldralösa hamnar på toppnivå. Frågan som startade tråden står
 * alltid först, sedan bästa svar, röststarka svar och resten i tidsordning.
 */
export function buildTree(posts: ForumPost[]): PostNode[] {
  const nodes = new Map<string, PostNode>(posts.map((post) => [post.id, { ...post, children: [] }]));
  const roots: PostNode[] = [];
  for (const node of nodes.values()) (nodes.get(node.parent_id ?? "")?.children ?? roots).push(node);

  const byTime = (a: ForumPost, b: ForumPost) => a.created_at.localeCompare(b.created_at);
  const opening = roots.filter((post) => post.is_op).sort(byTime)[0];
  const score = (post: ForumPost) => post.up_votes - post.down_votes;
  const sort = (list: PostNode[]) => {
    list.sort(
      (a, b) =>
        Number(b === opening) - Number(a === opening) || Number(b.is_best) - Number(a.is_best) || score(b) - score(a) || byTime(a, b),
    );
    for (const node of list) sort(node.children);
  };
  sort(roots);
  return roots;
}
