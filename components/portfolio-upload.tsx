"use client";

import { FileImage, LoaderCircle, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const types = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

// Adapted from Blocks.so file-upload-06 (MIT). Status sections reflect the real upload state.
export function PortfolioUpload({ file, onChange, uploading, existing }: {
  file: File | null;
  onChange: (file: File | null) => void;
  uploading: boolean;
  existing?: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();

  function select(next?: File) {
    if (!next || uploading) return;
    if (!types.includes(next.type) || next.size > 5 * 1024 * 1024) {
      setError("Choose a JPEG, PNG, or WebP image up to 5 MB.");
      return;
    }
    setError(undefined);
    onChange(next);
  }

  return (
    <div className="grid gap-3">
      <div data-dragging={dragging && !uploading} className="data-[dragging=true]:border-primary data-[dragging=true]:bg-accent grid justify-items-center gap-2 rounded-lg border border-dashed bg-background px-4 py-5 text-center"
        onDragOver={(event) => { event.preventDefault(); setDragging(event.dataTransfer.types.includes("Files")); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
        onDrop={(event) => { event.preventDefault(); setDragging(false); select(event.dataTransfer.files[0]); }}
      >
        <Upload size={19} aria-hidden="true" className="text-muted-foreground" />
        <input
          ref={input}
          type="file"
          accept={types.join(",")}
          tabIndex={-1}
          className="hidden"
          aria-label="Project image"
          disabled={uploading}
          onChange={(event) => {
            select(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <Button type="button" variant="outline" onClick={() => input.current?.click()} disabled={uploading}>
          {existing || file ? "Choose another photo" : "Choose a photo"}
        </Button>
        <p className="text-xs text-muted-foreground">Or drop a JPEG, PNG, or WebP image here. Up to 5 MB.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {file && (
        <div className="overflow-hidden rounded-lg border" aria-busy={uploading}>
          <p className="border-b bg-muted px-3 py-2 text-xs font-medium" role="status">
            {uploading ? "Uploading" : "Ready to upload"}
          </p>
          <div className="flex items-center gap-3 p-3">
            {uploading ? <LoaderCircle size={18} className="shrink-0 animate-spin" aria-hidden="true" /> : <FileImage size={18} className="shrink-0" aria-hidden="true" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">{Math.max(1, Math.round(file.size / 1024))} KB</p>
            </div>
            <Button type="button" variant="ghost" aria-label="Remove selected photo" disabled={uploading} onClick={() => { setError(undefined); onChange(null); }}><X /></Button>
          </div>
        </div>
      )}
      {existing && !file && <p className="text-sm text-muted-foreground">A photo is already uploaded for this project.</p>}
    </div>
  );
}
