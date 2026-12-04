"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const SlideActionButton = dynamic(() => import("@/components/ui/slide-action-button").then((module) => module.SlideActionButton), {
  loading: () => <div aria-hidden="true" className="h-16 rounded-lg bg-muted" />,
});

export function CancelJobControl({ title, disabled, pending, onConfirm }: {
  title: string;
  disabled: boolean;
  pending: boolean;
  onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  const keep = useRef<HTMLButtonElement>(null);

  function confirm() {
    if (disabled) return;
    setOpen(false);
    onConfirm();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" disabled={disabled}>{pending ? "Cancelling…" : "Cancel"}</Button>
      </DialogTrigger>
      <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); keep.current?.focus(); }}>
        <DialogTitle>Cancel job request?</DialogTitle>
        <DialogDescription>{title}</DialogDescription>
        <SlideActionButton className="w-full" onComplete={confirm}>Slide to cancel request</SlideActionButton>
        <div className="flex flex-wrap justify-end gap-2">
          <DialogClose asChild><Button ref={keep} variant="outline">Keep request</Button></DialogClose>
          <Button variant="destructive" disabled={disabled} onClick={confirm}>Cancel request</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
