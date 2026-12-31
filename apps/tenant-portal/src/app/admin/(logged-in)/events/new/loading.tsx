import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function NewEventLoading() {
  return (
    <LoadingArea className="mx-auto grid max-w-3xl gap-6">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-160 rounded-2xl" />
    </LoadingArea>
  );
}
