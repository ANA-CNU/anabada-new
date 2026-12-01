import { ArrowLeft, ArrowRight, ChevronRight, Pencil, RotateCcw } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { z } from "zod";
import { BoardToolbar } from "@/mobile/board-toolbar";
import { mobileDate, MobileCard } from "@/mobile/lists";
import styles from "@/mobile/mobile.module.css";
import blog from "@/mobile/blog.module.css";
import { getSession } from "@/server/auth/session";
import { listPosts, popularTags } from "@/server/board/repository";
import { boardQuerySchema } from "@/server/board/validation";

export const metadata: Metadata = { title: "블로그" };

const mobileBoardQuery = boardQuerySchema.extend({ sort: z.enum(["newest", "oldest"]).catch("newest") });

export default async function MobileBoardPage({ searchParams }: {
  readonly searchParams: Promise<{ readonly page?: string; readonly tag?: string; readonly q?: string; readonly sort?: string }>;
}) {
  const query = mobileBoardQuery.parse(await searchParams);
  const oldestFirst = query.sort === "oldest";
  const hasSearch = Boolean(query.q || query.tag);
  const [result, popular, session] = await Promise.all([
    listPosts(query.page, query.tag, query.q, undefined, oldestFirst).catch(() => null),
    popularTags().catch(() => []),
    getSession(),
  ]);
  const tagNames = popular.map(({ tag }) => tag);
  if (query.tag && !tagNames.includes(query.tag)) tagNames.unshift(query.tag);

  const boardHref = (tag?: string, page?: number) => {
    const search = new URLSearchParams({
      ...(query.q ? { q: query.q } : {}),
      ...(tag ? { tag } : {}),
      ...(oldestFirst ? { sort: "oldest" } : {}),
      ...(page ? { page: String(page) } : {}),
    }).toString();
    return search ? `/board?${search}` : "/board";
  };

  return <>
    <header className={blog.heading}>
      <div className={styles.pageHeading}>
        <h1>블로그</h1>
        <p>ANA 부원들의 알고리즘 풀이와 기록</p>
      </div>
      <div className={blog.actions}>
        {session && <Link href="/board/mine" className={blog.secondary}>내 글</Link>}
        <Link href={session ? "/board/new" : "/login"} className={blog.primary}>
          <Pencil size={15} aria-hidden="true" /> {session ? "글 쓰기" : "로그인하고 글 쓰기"}
        </Link>
      </div>
    </header>
    <BoardToolbar key={boardHref(query.tag)} query={query.q} tag={query.tag} oldestFirst={oldestFirst} tags={tagNames} />
    <section className={styles.section} aria-labelledby="mobile-board-list">
      <div className={`${styles.sectionHeading} ${blog.listHeading}`}>
        <h2 id="mobile-board-list">{query.q ? "검색 결과" : query.tag ? `#${query.tag}` : oldestFirst ? "게시글" : "최신 글"}</h2>
      </div>
      <MobileCard>
        {result?.posts.length ? <ul className={styles.rows}>
          {result.posts.map((post) => (
            <li key={post.id}>
              <Link href={`/board/${post.id}`} prefetch={false} className={blog.postRow}>
                <span className={blog.postCopy}>
                  <strong>{post.title}</strong>
                  {post.excerpt && <span className={blog.excerpt}>{post.excerpt}</span>}
                  <small>{post.authorName} · <time dateTime={post.createdAt.toISOString()}>{mobileDate.format(post.createdAt)}</time></small>
                </span>
                <ChevronRight size={17} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul> : <div className={blog.empty}>
          <p>{result ? (hasSearch ? "조건에 맞는 글이 없어요." : "아직 작성된 글이 없어요.") : "글을 불러오지 못했어요."}</p>
          {result ? <Link href={hasSearch ? "/board" : session ? "/board/new" : "/login"} className={hasSearch ? blog.secondary : blog.primary}>
            {hasSearch ? "검색 초기화" : "첫 글 쓰기"}<ChevronRight size={15} aria-hidden="true" />
          </Link> : <a href={boardHref(query.tag, query.page)} className={blog.secondary}>다시 불러오기</a>}
        </div>}
      </MobileCard>
      {result && result.posts.length > 0 && hasSearch && <Link href="/board" prefetch={false} className={`${blog.secondary} ${blog.resetSearch}`}><RotateCcw size={15} aria-hidden="true" /> 검색 초기화</Link>}
      {result && result.pages > 1 && <nav className={blog.pagination} aria-label="게시글 페이지 이동">
        {result.page > 1 ? <Link href={boardHref(query.tag, result.page - 1)} prefetch={false} className={blog.secondary}><ArrowLeft size={15} aria-hidden="true" /> 이전</Link> : <span />}
        <span>{result.page} / {result.pages}</span>
        {result.page < result.pages ? <Link href={boardHref(query.tag, result.page + 1)} prefetch={false} className={blog.secondary}>다음 <ArrowRight size={15} aria-hidden="true" /></Link> : <span />}
      </nav>}
    </section>
  </>;
}
