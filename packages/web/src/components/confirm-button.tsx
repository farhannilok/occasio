"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
} from "@occasio/ui";
import type { ComponentProps } from "react";
import { useLocale } from "../locale/locale-provider";

type ConfirmButtonProps = Pick<
  ComponentProps<typeof Button>,
  "variant" | "disabled" | "isLoading"
> & {
  label: string;
  title: string;
  description: string;
  onConfirm: () => void;
};

/** A button that asks once more before it does something. */
export function ConfirmButton({
  label,
  title,
  description,
  onConfirm,
  variant,
  ...button
}: ConfirmButtonProps) {
  const { messages } = useLocale();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={variant} {...button}>
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
          <AlertDialogAction
            variant={variant === "destructive" ? "destructive" : "default"}
            onClick={onConfirm}
          >
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
