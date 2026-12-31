import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function ManageEventLoading() {
  return (
    <LoadingArea className="grid gap-6">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="h-14 w-72 max-w-full" />
      <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
        <div className="grid gap-6">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
        <div className="grid gap-6">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    </LoadingArea>
  );
}
