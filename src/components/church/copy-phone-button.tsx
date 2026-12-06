'use client';

import { Copy } from 'lucide-react';
import { toast } from 'sonner';

export function CopyPhoneButton({
  phoneDisplay,
  label,
  copiedMessage,
}: {
  phoneDisplay: string;
  label: string;
  copiedMessage: string;
}) {
  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText(phoneDisplay);
      toast.success(copiedMessage);
    } catch {
      /* clipboard permission denied */
    }
  };

  return (
    <button
      type="button"
      onClick={copyPhone}
      className="mt-1.5 inline-flex items-center gap-1 rounded text-xs font-medium text-muted-foreground transition-colors hover:text-gold-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Copy className="h-3 w-3" aria-hidden="true" />
      {label}
    </button>
  );
}
