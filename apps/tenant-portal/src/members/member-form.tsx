"use client";

import {
  assignableRoleSchema,
  DEFAULT_PERMISSIONS,
  type Permission,
  permissionSchema,
  type StaffMember,
  staffMemberDetailsSchema,
  temporaryPasswordSchema,
} from "@occasio/contracts";
import {
  Button,
  Card,
  CheckboxField,
  Field,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TextField,
} from "@occasio/ui";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { findInvalidFields } from "@/form/find-invalid-fields";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";
import { MEMBERS_PATH } from "./member-list-query";
import { TemporaryPasswordPanel } from "./temporary-password-panel";

interface MemberFormProps {
  /** Leave out to add someone new. */
  member?: StaffMember;
  /** What the logged-in person may do. They cannot give away more than that. */
  ownPermissions: Permission[];
}

export function MemberForm({ member, ownPermissions }: MemberFormProps) {
  const { messages } = useLocale();
  const texts = messages.members;
  const [role, setRole] = useState<string>(member?.role ?? "gate");
  const [permissions, setPermissions] = useState<Permission[]>(
    member?.permissions ?? usualPermissions("gate", ownPermissions),
  );
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [created, setCreated] = useState<{ name: string; password: string } | null>(null);
  const { save, isSaving, isSaved, errorMessage } = useSave();

  function chooseRole(newRole: string) {
    setRole(newRole);
    setPermissions(usualPermissions(newRole, ownPermissions));
  }

  function togglePermission(permission: Permission, isOn: boolean) {
    const others = permissions.filter((other) => other !== permission);
    setPermissions(isOn ? [...others, permission] : others);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const details = staffMemberDetailsSchema.safeParse({
      name: form.get("name"),
      phone: form.get("phone"),
      email: form.get("email"),
      role,
      permissions,
    });
    setInvalidFields(findInvalidFields(details));
    if (!details.success) return;
    if (member) {
      save("PUT", `/staff/members/${member.id}`, details.data);
      return;
    }
    save("POST", "/staff/members", details.data, (data) =>
      setCreated({
        name: details.data.name,
        password: temporaryPasswordSchema.parse(data).temporaryPassword,
      }),
    );
  }

  if (created) {
    return (
      <TemporaryPasswordPanel name={created.name} password={created.password}>
        <Button asChild>
          <Link href={MEMBERS_PATH}>{texts.done}</Link>
        </Button>
      </TemporaryPasswordPanel>
    );
  }

  const describe = (name: "name" | "phone" | "email") => ({
    name,
    label: texts[name],
    required: true,
    defaultValue: member?.[name] ?? "",
    error: invalidFields.includes(name) ? messages.staff.fieldInvalid : undefined,
    // Otherwise the browser fills in the details of whoever is adding a colleague.
    autoComplete: "off",
  });
  const cannotGiveAll = ownPermissions.length < permissionSchema.options.length;

  return (
    <Card>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5">
        <h2 className="text-lg font-semibold">{texts.details}</h2>
        <TextField {...describe("name")} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField {...describe("phone")} type="tel" hint={texts.phoneHint} />
          <TextField {...describe("email")} type="email" />
        </div>
        <Field label={texts.role} required>
          {(control) => (
            <Select value={role} onValueChange={chooseRole}>
              <SelectTrigger {...control} className="w-full sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {assignableRoleSchema.options.map((option) => (
                  <SelectItem key={option} value={option}>
                    {messages.roles[option]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
        <fieldset className="grid gap-3">
          <legend className="font-medium">{texts.permissions}</legend>
          <p className="text-sm text-muted-foreground">
            {texts.permissionsHint} {cannotGiveAll && texts.permissionMissing}
          </p>
          {permissionSchema.options.map((permission) => (
            <CheckboxField
              key={permission}
              label={messages.permissions[permission]}
              checked={permissions.includes(permission)}
              disabled={!ownPermissions.includes(permission)}
              onCheckedChange={(isOn) => togglePermission(permission, isOn === true)}
            />
          ))}
        </fieldset>
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" isLoading={isSaving}>
            {member ? messages.common.save : texts.add}
          </Button>
          <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
        </div>
      </form>
    </Card>
  );
}

function usualPermissions(role: string, ownPermissions: Permission[]): Permission[] {
  return DEFAULT_PERMISSIONS[assignableRoleSchema.parse(role)].filter((permission) =>
    ownPermissions.includes(permission),
  );
}
