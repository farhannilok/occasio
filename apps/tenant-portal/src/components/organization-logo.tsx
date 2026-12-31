import type { Organization } from "@occasio/contracts";
import { classNames } from "@occasio/ui";

interface OrganizationLogoProps {
  organization: Pick<Organization, "logoImageId">;
  className?: string;
}

/** Shows nothing for an organization without a logo. Its name always stands beside this. */
export function OrganizationLogo({ organization, className }: OrganizationLogoProps) {
  if (!organization.logoImageId) return null;
  return (
    // A plain <img>, because the API has already made the picture small.
    <img
      src={`/api/images/${organization.logoImageId}`}
      alt=""
      className={classNames("shrink-0 object-contain", className)}
    />
  );
}
