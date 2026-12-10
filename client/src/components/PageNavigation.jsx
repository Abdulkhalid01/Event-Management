import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/**
 * Checks whether React Router has an in-app history entry to go back to.
 */
export function hasInAppHistory() {
  return (
    typeof window !== 'undefined' &&
    window.history.state !== null &&
    typeof window.history.state.idx === 'number' &&
    window.history.state.idx > 0
  );
}

/**
 * Returns a handler that navigates back in browser history when available,
 * or falls back to an appropriate in-app route when opened directly.
 */
export function useSmartBack(fallbackTo = '/') {
  const navigate = useNavigate();

  return () => {
    if (hasInAppHistory()) {
      navigate(-1);
    } else {
      navigate(fallbackTo);
    }
  };
}

export function PageNavigation({
  fallbackTo = '/',
  backLabel = 'Back',
  className = '',
  variant = 'light',
}) {
  const handleBack = useSmartBack(fallbackTo);

  const buttonClasses =
    variant === 'dark'
      ? 'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-1 focus:ring-offset-[#14213D] sm:px-3 sm:text-sm'
      : 'btn-nav shrink-0 px-2.5 sm:px-3';

  return (
    <div className={`flex shrink-0 items-center gap-1.5 sm:gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleBack}
        className={buttonClasses}
        aria-label={backLabel}
        title="Go back to previous page"
      >
        <ArrowLeft className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
        <span>{backLabel}</span>
      </button>
    </div>
  );
}
