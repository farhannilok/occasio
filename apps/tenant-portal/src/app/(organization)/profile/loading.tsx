import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function ProfileLoading() {
  return (
    <LoadingArea className="mx-auto grid max-w-xl gap-6">
      <Skeleton className="h-14 w-56" />
      <Skeleton className="h-150 rounded-2xl" />
    </LoadingArea>
  );
}
