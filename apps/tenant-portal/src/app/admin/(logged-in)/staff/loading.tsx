import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function MembersLoading() {
  return (
    <LoadingArea className="grid gap-6">
      <Skeleton className="h-14 w-56" />
      <Skeleton className="h-72 rounded-xl" />
    </LoadingArea>
  );
}
