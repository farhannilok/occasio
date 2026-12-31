import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@occasio/web";

export default function NewOrganizationLoading() {
  return (
    <LoadingArea className="mx-auto grid w-full max-w-3xl gap-6">
      <Skeleton className="h-14 w-56" />
      <Skeleton className="h-80 rounded-xl" />
      <Skeleton className="h-56 rounded-xl" />
    </LoadingArea>
  );
}
