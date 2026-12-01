import type { ComponentProps } from "react";
import EditPostPage from "@/app/board/[id]/edit/page";
import styles from "@/app/board/board.module.css";

export const metadata = { title: "글 수정" };

export default function MobileEditPostPage(props: ComponentProps<typeof EditPostPage>) {
  return <div className={styles.mobileWorkspace}><EditPostPage {...props} /></div>;
}
