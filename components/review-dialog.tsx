"use client";

import { StarRating } from "@/components/ui/star-rating";
import { useId, useState, type FormEvent, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ReviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobId: string | null;
  onSubmitted: (review: { rating: number; comment: string | null }) => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
};

// Adapts the field and action layout from Blocks.so dialog-03 (MIT).
export function ReviewDialog({ open, onOpenChange, jobId, onSubmitted, returnFocusRef }: ReviewDialogProps) {
  const [sent, setSent] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const commentId = useId();

  function close() {
    onOpenChange(false);
    setSent(false);
    setRating(0);
    setComment("");
    setError(undefined);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!jobId || !rating || submitting) return;
    setSubmitting(true);
    setError(undefined);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, rating, comment: comment.trim() || undefined }),
      });
      if (!response.ok) throw new Error("Review request failed");
      setSent(true);
      onSubmitted({ rating, comment: comment.trim() || null });
    } catch {
      setError("Your review could not be submitted. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !submitting) close(); }}>
      <DialogContent showCloseButton={!submitting} onCloseAutoFocus={(event) => {
        if (returnFocusRef?.current) {
          event.preventDefault();
          returnFocusRef.current.focus();
        }
      }}>
        <DialogHeader>
          <DialogTitle>{sent ? "Review submitted" : "Review this job"}</DialogTitle>
          <DialogDescription>{sent ? "Thank you for sharing your experience." : "Rate the work and add a comment if you’d like."}</DialogDescription>
        </DialogHeader>
        {sent ? <div className="motion-state-enter space-y-4">
          <StarRating value={rating} readOnly /><Button onClick={close}>Done</Button>
        </div> : <form onSubmit={submit} className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Rating</legend>
            <StarRating value={rating} onValueChange={setRating} disabled={submitting} size={26} />
          </fieldset>
          <div className="space-y-2">
            <Label htmlFor={commentId}>Comment <span className="text-muted-foreground">(optional)</span></Label>
            <Textarea id={commentId} value={comment} onChange={(event) => setComment(event.target.value)} maxLength={500} rows={4} disabled={submitting} />
            <p className="text-right text-xs text-muted-foreground">{comment.length}/500</p>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="border-t pt-4">
            <Button type="button" variant="outline" disabled={submitting} onClick={close}>Cancel</Button>
            <Button type="submit" disabled={!rating || submitting}>{submitting ? "Submitting…" : "Submit review"}</Button>
          </DialogFooter>
        </form>}
      </DialogContent>
    </Dialog>
  );
}
