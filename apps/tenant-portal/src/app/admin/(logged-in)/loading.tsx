import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function DashboardLoading() {
  return (
    <LoadingArea className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-16 w-56" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </LoadingArea>
  );
}
