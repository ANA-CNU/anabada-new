import Image from "next/image";
import { showcasePrints } from "./contest-showcase";
import styles from "./contest-showcase.module.css";

export function ContestEventPrint({ name }: { readonly name: keyof typeof showcasePrints }) {
  return (
    <figure className={styles.eventPrint}>
      <Image className={styles.printImage} {...showcasePrints[name]} unoptimized />
    </figure>
  );
}
