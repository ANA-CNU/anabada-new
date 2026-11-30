import { ParticipationGuide } from "@/components/site/participation-guide";
import { PublicShell } from "@/components/site/public-shell";

export const metadata = { title: "참여 안내" };

export default function EnterPage() {
  return (
    <PublicShell>
      <main className="site-frame site-guide">
        <ParticipationGuide />
      </main>
    </PublicShell>
  );
}
