"use client";

import type { GuestListQuery } from "@occasio/contracts";
import { Button, TextField } from "@occasio/ui";
import { Search } from "lucide-react";
import Form from "next/form";
import { useFormStatus } from "react-dom";
import { useLocale } from "@/locale/locale-provider";
import { GUEST_LIST_PATH, toSearchParams } from "./guest-list-path";

/** Puts the search in the web address, so the result can be shared and reloaded. */
export function GuestSearch({ query }: { query: GuestListQuery }) {
  const { messages } = useLocale();
  const texts = messages.guestList;
  // A new search keeps the filters and the order, and starts at the first page.
  const others = [...toSearchParams({ ...query, search: "", page: 1 })];
  return (
    <Form action={GUEST_LIST_PATH} className="flex w-full items-end gap-2 sm:w-80">
      <div className="grow">
        <TextField
          type="search"
          name="search"
          label={texts.search}
          defaultValue={query.search}
          placeholder={texts.searchPlaceholder}
          maxLength={80}
        />
      </div>
      {others.map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <SearchButton label={texts.search} />
    </Form>
  );
}

/** A part of its own, because only something inside a form can tell that it is busy. */
function SearchButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="icon" isLoading={pending} aria-label={label}>
      <Search aria-hidden="true" />
    </Button>
  );
}
