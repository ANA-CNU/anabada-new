import type { ComponentProps } from "react";
import NewPostPage from "@/app/board/new/page";
import styles from "@/app/board/board.module.css";

export const metadata = { title: "글 쓰기" };

export default function MobileNewPostPage(props: ComponentProps<typeof NewPostPage>) {
  return <div className={styles.mobileWorkspace}><NewPostPage {...props} /></div>;
}
