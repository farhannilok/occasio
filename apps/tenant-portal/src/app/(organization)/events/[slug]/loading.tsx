import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function EventLoading() {
  return (
    <LoadingArea className="grid gap-10">
      <Skeleton className="h-60 rounded-3xl" />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <Skeleton className="h-52 rounded-2xl lg:order-last" />
        <div className="grid gap-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-5" />
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="mt-6 h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
      </div>
    </LoadingArea>
  );
}
