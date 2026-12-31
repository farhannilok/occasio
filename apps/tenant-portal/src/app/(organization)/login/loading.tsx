import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@occasio/web";
import { CenteredArea } from "@/components/centered-area";

export default function LoginLoading() {
  return (
    <CenteredArea>
      <LoadingArea>
        <Skeleton className="h-80 rounded-2xl" />
      </LoadingArea>
    </CenteredArea>
  );
}
