import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function MyTicketsLoading() {
  return (
    <LoadingArea className="mx-auto grid max-w-2xl gap-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-36 rounded-xl" />
    </LoadingArea>
  );
}
