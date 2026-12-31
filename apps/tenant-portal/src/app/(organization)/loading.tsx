import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function HomeLoading() {
  return (
    <LoadingArea className="grid gap-12">
      <Skeleton className="h-72 rounded-3xl" />
      <div className="grid gap-5">
        <Skeleton className="h-8 w-40" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
      </div>
    </LoadingArea>
  );
}
