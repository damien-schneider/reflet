import type { BlogPost } from "@/lib/blog";

const HOW_MANY = 3;

/** Where to go next: the same kind of post first, the newest of each first. */
export function relatedPosts(
  posts: readonly BlogPost[],
  current: BlogPost
): BlogPost[] {
  const others = posts.filter(({ slug }) => slug !== current.slug);
  const sameKind = ({ meta }: BlogPost) =>
    meta.category === current.meta.category;
  return [
    ...others.filter(sameKind),
    ...others.filter((post) => !sameKind(post)),
  ].slice(0, HOW_MANY);
}
