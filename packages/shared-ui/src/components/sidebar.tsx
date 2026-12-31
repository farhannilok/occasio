"use client";

import { PanelLeftIcon } from "lucide-react";
import { Dialog, Slot, Tooltip } from "radix-ui";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { classNames } from "../class-names";
import { SIDEBAR_COOKIE_NAME } from "../sidebar-cookie";
import { useIsMobile } from "../use-is-mobile";
import { Button } from "./button";

/**
 * The shadcn/ui sidebar (https://ui.shadcn.com/docs/components/sidebar), with the parts we
 * use. On a computer it folds to a strip of icons, and on a phone it slides in. Nothing
 * here moves to the end of <body>, so it keeps the colours of the portal around it.
 */

const COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

interface SidebarState {
  isMobile: boolean;
  isExpanded: boolean;
  isOpenOnMobile: boolean;
  setIsOpenOnMobile: (isOpen: boolean) => void;
  toggle: () => void;
}

const SidebarContext = createContext<SidebarState | null>(null);

export function useSidebar(): SidebarState {
  const state = useContext(SidebarContext);
  if (!state) throw new Error("useSidebar must be used inside a SidebarProvider");
  return state;
}

interface SidebarProviderProps {
  isExpandedAtFirst: boolean;
  children: ReactNode;
}

export function SidebarProvider({ isExpandedAtFirst, children }: SidebarProviderProps) {
  const isMobile = useIsMobile();
  const [isExpanded, setIsExpanded] = useState(isExpandedAtFirst);
  const [isOpenOnMobile, setIsOpenOnMobile] = useState(false);

  function toggle() {
    if (isMobile) {
      setIsOpenOnMobile(!isOpenOnMobile);
      return;
    }
    setIsExpanded(!isExpanded);
    // biome-ignore lint/suspicious/noDocumentCookie: the newer way does not work in every browser yet
    document.cookie = `${SIDEBAR_COOKIE_NAME}=${!isExpanded}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; samesite=lax`;
  }

  // Ctrl+B or ⌘B, the same as in the original and in many editors.
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "b" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  return (
    <SidebarContext value={{ isMobile, isExpanded, isOpenOnMobile, setIsOpenOnMobile, toggle }}>
      <Tooltip.Provider delayDuration={0}>
        <div className="flex min-h-svh w-full">{children}</div>
      </Tooltip.Provider>
    </SidebarContext>
  );
}

/** The title is read aloud when the sidebar slides in on a phone. */
export function Sidebar({ title, children }: { title: string; children: ReactNode }) {
  const { isMobile, isExpanded, isOpenOnMobile, setIsOpenOnMobile } = useSidebar();

  if (isMobile) {
    return (
      <Dialog.Root open={isOpenOnMobile} onOpenChange={setIsOpenOnMobile}>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-50 flex h-full w-72 flex-col border-r bg-sidebar text-sidebar-foreground shadow-lg transition ease-in-out data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:duration-500 data-[state=open]:slide-in-from-left"
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Root>
    );
  }

  return (
    <aside
      aria-label={title}
      className="group hidden w-64 shrink-0 transition-[width] duration-200 ease-linear data-[collapsible=icon]:w-12 md:block"
      data-collapsible={isExpanded ? "" : "icon"}
    >
      <div className="fixed inset-y-0 left-0 z-10 flex h-svh w-64 flex-col border-r bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-linear group-data-[collapsible=icon]:w-12">
        {children}
      </div>
    </aside>
  );
}

export function SidebarTrigger({ label }: { label: string }) {
  const { toggle } = useSidebar();
  return (
    <Button variant="ghost" size="icon-sm" onClick={toggle} aria-label={label}>
      <PanelLeftIcon aria-hidden="true" />
    </Button>
  );
}

export function SidebarHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={classNames("flex flex-col gap-2 p-2", className)} {...props} />;
}

export function SidebarContent({ className, ...props }: ComponentProps<"nav">) {
  return (
    <nav
      className={classNames(
        "flex min-h-0 flex-1 flex-col gap-2 overflow-auto p-2 group-data-[collapsible=icon]:overflow-hidden",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={classNames("flex flex-col gap-2 border-t p-2", className)} {...props} />;
}

export function SidebarMenu({ className, ...props }: ComponentProps<"ul">) {
  return <ul className={classNames("flex w-full min-w-0 flex-col gap-1", className)} {...props} />;
}

type SidebarMenuButtonProps = ComponentProps<"button"> & {
  /** Shown beside the icon while the sidebar is folded. */
  tooltip: string;
  isActive?: boolean;
  isLarge?: boolean;
  asChild?: boolean;
};

export function SidebarMenuButton({
  tooltip,
  isActive = false,
  isLarge = false,
  asChild = false,
  className,
  ...props
}: SidebarMenuButtonProps) {
  const { isMobile, isExpanded } = useSidebar();
  const Component = asChild ? Slot.Root : "button";
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <Component
          data-active={isActive}
          className={classNames(
            "flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm outline-hidden ring-sidebar-ring transition-[width,height,padding] group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0",
            isLarge ? "h-12 group-data-[collapsible=icon]:p-0!" : "h-8",
            className,
          )}
          {...props}
        />
      </Tooltip.Trigger>
      <Tooltip.Content
        side="right"
        hidden={isExpanded || isMobile}
        className="z-50 w-fit rounded-md bg-foreground px-3 py-1.5 text-xs text-background"
      >
        {tooltip}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
