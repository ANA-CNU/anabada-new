import { ArrowLeft, Pencil, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { mobileDate } from "@/mobile/lists";
import blog from "@/mobile/blog.module.css";
import { ProfileAvatar } from "@/home/components/ProfileAvatar";
import { getSession } from "@/server/auth/session";
import { legacyBodyToHtml } from "@/server/board/html";
import { renderPostHtml } from "@/server/board/render-html";
import { getPost } from "@/server/board/repository";
import { canManagePost, postIdSchema } from "@/server/board/validation";
import { DeleteForm } from "@/app/board/DeleteForm";
import boardStyles from "@/app/board/board.module.css";

export const metadata: Metadata = { title: "글 읽기" };

export default async function MobilePostPage({ params }: {
  readonly params: Promise<{ readonly id: string }>;
}) {
  const id = postIdSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const [result, session] = await Promise.allSettled([getPost(id.data), getSession()]);
  if (session.status === "rejected") throw session.reason;
  if (result.status === "fulfilled" && !result.value) notFound();
  const post = result.status === "fulfilled" ? result.value : null;

  return <>
    <Link href="/board" prefetch={false} className={blog.secondary}><ArrowLeft size={16} aria-hidden="true" /> 블로그</Link>
    {post ? (
      <article className={blog.article}>
        <header className={blog.articleHeader}>
          <h1>{post.title}</h1>
          <div className={blog.articleMeta}>
            {post.authorId === null ? <span>{post.authorName}</span> : <Link href={`/user/${post.authorId}`} className={blog.authorLink}>
              {post.authorHandle
                ? <ProfileAvatar handle={post.authorHandle} size={24} />
                : <span className={blog.authorIcon}><UserRound size={14} aria-hidden="true" /></span>}
              {post.authorHandle ?? post.authorName}
            </Link>}
            <time dateTime={post.createdAt.toISOString()}>{mobileDate.format(post.createdAt)}</time>
          </div>
          {post.tags.length > 0 && <nav aria-label="게시글 태그" className={blog.articleTags}>
            {post.tags.map((tag) => <Link key={tag} href={`/board?tag=${encodeURIComponent(tag)}`} className={blog.articleTag} prefetch={false}>#{tag}</Link>)}
          </nav>}
        </header>
        <div data-post-body className={blog.prose} dangerouslySetInnerHTML={{
          __html: renderPostHtml(post.bodyKey.endsWith(".html") ? post.body : legacyBodyToHtml(post.body)),
        }} />
        {canManagePost(session.value, post.authorId) && <footer className={`${blog.articleActions} ${boardStyles.mobileWorkspace}`}>
          <Link href={`/board/${post.id}/edit`} className={blog.secondary}><Pencil size={15} aria-hidden="true" />글 수정</Link>
          <Link href="/board/mine" className={blog.quiet}>내 글</Link>
          <DeleteForm id={post.id} />
        </footer>}
      </article>
    ) : <div className={blog.empty}>
      <p>글을 불러오지 못했어요.</p>
      <a href={`/board/${id.data}`} className={blog.secondary}>다시 불러오기</a>
    </div>}
  </>;
}
