import { classNames } from "@occasio/ui";
import { ExternalLink } from "lucide-react";

/** Opens an organization's own site in a new tab. The address comes without "https://". */
export function SiteLink({ address, className }: { address: string; className?: string }) {
  return (
    <a
      href={`//${address}`}
      target="_blank"
      rel="noreferrer"
      className={classNames("inline-flex items-center gap-1.5 wrap-anywhere", className)}
    >
      {address}
      <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
    </a>
  );
}
