import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function RegistrationLoading() {
  return (
    <LoadingArea className="mx-auto grid w-full max-w-5xl gap-6">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-64 rounded-2xl" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </LoadingArea>
  );
}
