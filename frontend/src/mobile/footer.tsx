import { Code, Github, Users } from "lucide-react";
import Link from "next/link";
import { copyrightYear, footerContributors, footerLinks } from "@/components/site/footer-data";
import styles from "./mobile.module.css";

function FooterAbout() {
  return (
    <section aria-labelledby="mobile-footer-about">
      <h2 id="mobile-footer-about"><Code size={16} className="text-blue-400" aria-hidden="true" /><span>ANABADA</span></h2>
      <p className={styles.footerDescription}>충남대 ANA <span>알고리즘 커뮤니티</span></p>
      <nav aria-labelledby="mobile-footer-about">
        <ul className={styles.footerAboutLinks}>
          <li><Link href="/enter">참여 안내</Link></li>
          <li><a href={footerLinks.club}>ANA 동아리</a></li>
          <li><a href={footerLinks.group}>백준 그룹</a></li>
          <li><a href={footerLinks.repository}>GitHub</a></li>
        </ul>
      </nav>
    </section>
  );
}

function FooterContributors() {
  return (
    <section aria-labelledby="mobile-footer-contributors">
      <h2 id="mobile-footer-contributors"><Users size={16} aria-hidden="true" /><span>제작자</span></h2>
      <ul className={styles.footerContributorLinks} aria-labelledby="mobile-footer-contributors">
        {footerContributors.map(({ name, github }) => (
          <li key={github}>
            <a href={github} target="_blank" rel="noopener noreferrer">
              <Github size={13} aria-hidden="true" /><span>{name}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MobileFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerColumns}>
          <FooterAbout />
          <FooterContributors />
        </div>
        <div className={styles.footerMeta}>
          <nav className={styles.footerLegal} aria-label="정책 및 문의">
            <Link href="/privacy">개인정보처리방침</Link>
            <Link href="/terms">이용약관</Link>
            <a href={`${footerLinks.repository}/issues`} target="_blank" rel="noopener noreferrer">문의하기</a>
          </nav>
          <p className={styles.footerCopyright}>&copy; {copyrightYear.format(new Date())} Anabada. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
