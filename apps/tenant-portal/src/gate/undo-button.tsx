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
import { Undo2 } from "lucide-react";
import { useLocale } from "@/locale/locale-provider";

interface UndoButtonProps {
  label: string;
  title: string;
  description: string;
  isDisabled: boolean;
  onUndo: () => void;
}

/** Asks first, because an undone ticket can be used by someone else. */
export function UndoButton({ label, title, description, isDisabled, onUndo }: UndoButtonProps) {
  const { messages } = useLocale();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" disabled={isDisabled}>
          <Undo2 aria-hidden="true" />
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onUndo}>
            {messages.gate.undo}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
