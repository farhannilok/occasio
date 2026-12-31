"use client";

import type { LoginCodeChallenge } from "@occasio/contracts";
import { Card } from "@occasio/ui";
import { useState } from "react";
import { CodeStep } from "./code-step";
import { IdentifierStep } from "./identifier-step";

export interface SentCode {
  identifier: string;
  challenge: LoginCodeChallenge;
}

/** Two steps: ask for a code, then enter it. */
export function LoginForm() {
  const [sentCode, setSentCode] = useState<SentCode | null>(null);

  return (
    <Card>
      {sentCode ? (
        <CodeStep
          // A new code starts this step afresh, with empty boxes and a new clock.
          key={sentCode.challenge.challengeId}
          sentCode={sentCode}
          onSentAgain={setSentCode}
          onChangeIdentifier={() => setSentCode(null)}
        />
      ) : (
        <IdentifierStep onSent={setSentCode} />
      )}
    </Card>
  );
}
