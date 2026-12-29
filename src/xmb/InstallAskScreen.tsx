// Decky's question before installing Cross-Deck-Bar (installAsk.ts), laid out as Cross-Deck-Bar Update's page: ✕ yes, ○ no.
import { answerInstall, InstallAsk } from "../installAsk";
import { consume } from "./common";
import type { MenuInput } from "./GameMenu";
import { ProgressBar } from "./installing";
import { Page } from "./pages";

const BAR = { left: 308.5, width: 663, top: 398 };
const VERBS = ["Install", "Reinstall", "Update", "Downgrade", "Overwrite"];

export function InstallAskScreen({ input, ask }: { input: { current: MenuInput | undefined }; ask: InstallAsk }) {
  const verb = VERBS[ask.type] ?? "Install";
  input.current = {
    dir: consume,
    ok: (e) => {
      consume(e);
      answerInstall(true);
    },
    back: (e) => {
      consume(e);
      answerInstall(false);
    },
  };
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Page
        open
        title={{ text: "Cross-Deck-Bar Update", icon: "update" }}
        hints={ask.installing ? [] : [["face-dn", verb, 480], ["face-rt", "Cancel", 770]]}
      >
        <div style={{ position: "absolute", left: 0, right: 0, top: ask.installing ? 281 : 330, display: "flex", justifyContent: "center" }}>
          <div className="xmb-text" style={{ maxWidth: 800, fontSize: 18, lineHeight: "26px", whiteSpace: "pre-line", textAlign: "center" }}>
            {ask.installing ? "Installing...\nDo not turn off the system." : `${verb} Cross-Deck-Bar ${ask.version}?`}
          </div>
        </div>
        {ask.installing && <ProgressBar at={BAR} pct={100} gap={14} />}
      </Page>
    </div>
  );
}
