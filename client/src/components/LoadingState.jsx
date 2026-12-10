import { Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? 'min-h-screen' : 'py-16'
      }`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-8 w-8 animate-spin text-[#2563EB]" />
      <p className="text-sm font-medium text-[#64748B]">{message}</p>
    </div>
  );
}
