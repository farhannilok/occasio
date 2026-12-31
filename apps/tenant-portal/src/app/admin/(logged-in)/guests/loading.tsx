import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function GuestListLoading() {
  return (
    <LoadingArea className="grid gap-6">
      <Skeleton className="h-14 w-56" />
      <Skeleton className="h-16 max-w-md" />
      <Skeleton className="h-96 rounded-xl" />
    </LoadingArea>
  );
}
