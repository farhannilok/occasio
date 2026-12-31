import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@occasio/web";

export default function OrganizationsLoading() {
  return (
    <LoadingArea className="grid gap-6">
      <Skeleton className="h-14 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </LoadingArea>
  );
}
