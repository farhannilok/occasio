import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function EventListLoading() {
  return (
    <LoadingArea className="grid gap-3">
      <Skeleton className="mb-3 h-9 w-48" />
      <Skeleton className="h-18 rounded-xl" />
      <Skeleton className="h-18 rounded-xl" />
      <Skeleton className="h-18 rounded-xl" />
    </LoadingArea>
  );
}
