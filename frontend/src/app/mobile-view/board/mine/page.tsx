import type { ComponentProps } from "react";
import MyPostsPage from "@/app/board/mine/page";
import styles from "@/app/board/board.module.css";

export const metadata = { title: "내 글" };

export default function MobileMyPostsPage(props: ComponentProps<typeof MyPostsPage>) {
  return <div className={styles.mobileWorkspace}><MyPostsPage {...props} /></div>;
}
