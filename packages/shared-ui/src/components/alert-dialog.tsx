import { AlertDialog as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { classNames } from "../class-names";
import { Button } from "./button";

/**
 * The shadcn/ui alert dialog (https://ui.shadcn.com/docs/components/alert-dialog), for
 * questions that need an answer. It stays inside the page instead of moving to the end
 * of <body>, so it keeps the colours of the portal around it.
 */
export const AlertDialog = Primitive.Root;
export const AlertDialogTrigger = Primitive.Trigger;

export function AlertDialogContent({
  className,
  ...props
}: ComponentProps<typeof Primitive.Content>) {
  return (
    <>
      <Primitive.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <Primitive.Content
        className={classNames(
          "fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:max-w-lg",
          className,
        )}
        {...props}
      />
    </>
  );
}

export function AlertDialogTitle({ className, ...props }: ComponentProps<typeof Primitive.Title>) {
  return <Primitive.Title className={classNames("text-lg font-semibold", className)} {...props} />;
}

export function AlertDialogDescription({
  className,
  ...props
}: ComponentProps<typeof Primitive.Description>) {
  return (
    <Primitive.Description
      className={classNames("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export function AlertDialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={classNames("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

type AlertDialogButtonProps = ComponentProps<typeof Primitive.Action> &
  Pick<ComponentProps<typeof Button>, "variant">;

export function AlertDialogAction({ variant, ...props }: AlertDialogButtonProps) {
  return (
    <Button variant={variant} asChild>
      <Primitive.Action {...props} />
    </Button>
  );
}

export function AlertDialogCancel({ variant = "outline", ...props }: AlertDialogButtonProps) {
  return (
    <Button variant={variant} asChild>
      <Primitive.Cancel {...props} />
    </Button>
  );
}
