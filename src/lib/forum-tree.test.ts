import { describe, expect, it } from "vitest";
import type { ForumPost } from "@/lib/forum";
import { buildTree } from "./forum-tree";

const post = (id: string, minute: number, over: Partial<ForumPost> = {}) =>
  ({
    id,
    parent_id: null,
    created_at: `2026-12-27T10:${String(minute).padStart(2, "0")}:00Z`,
    up_votes: 0,
    down_votes: 0,
    is_best: false,
    is_op: false,
    ...over,
  }) as ForumPost;
const ids = (posts: ForumPost[]) => buildTree(posts).map((node) => node.id);

describe("trådens ordning", () => {
  it("frågan står först även när svaren har fler röster eller är bästa svar", () => {
    const posts = [post("populärt", 2, { up_votes: 9 }), post("bäst", 3, { is_best: true }), post("fråga", 1, { is_op: true })];
    expect(ids(posts)).toEqual(["fråga", "bäst", "populärt"]);
  });

  it("frågeställarens senare inlägg sorteras som andras", () => {
    const posts = [post("fråga", 1, { is_op: true }), post("tack", 5, { is_op: true }), post("svar", 3, { up_votes: 1 })];
    expect(ids(posts)).toEqual(["fråga", "svar", "tack"]);
  });

  it("svar hamnar under sitt inlägg, och föräldralösa syns ändå", () => {
    const tree = buildTree([post("fråga", 1, { is_op: true }), post("svar", 2, { parent_id: "fråga" }), post("ensam", 3, { parent_id: "borta" })]);
    expect(tree.map((node) => [node.id, node.children.map((child) => child.id)])).toEqual([
      ["fråga", ["svar"]],
      ["ensam", []],
    ]);
  });
});
