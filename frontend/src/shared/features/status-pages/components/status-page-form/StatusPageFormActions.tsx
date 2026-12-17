import { Loader2 } from 'lucide-react';
import {
  FORM_PRIMARY_BUTTON_CLASSES,
  FORM_SECONDARY_BUTTON_CLASSES,
} from '@/shared/lib/form-styles';

interface StatusPageFormActionsProps {
  readonly pending: boolean;
  readonly isEditing: boolean;
  readonly onCancel: () => void;
}

export function StatusPageFormActions({
  pending,
  isEditing,
  onCancel,
}: StatusPageFormActionsProps) {
  return (
    <div className="flex flex-col gap-2.5 border-t border-zinc-800/70 pt-5">
      <button
        type="submit"
        disabled={pending}
        className={FORM_PRIMARY_BUTTON_CLASSES}
      >
        {pending ? (
          <>
            <Loader2
              aria-hidden="true"
              size={15}
              strokeWidth={2}
              className="animate-spin"
            />
            {isEditing ? 'Saving changes…' : 'Creating status page…'}
          </>
        ) : isEditing ? (
          'Save changes'
        ) : (
          'Create status page'
        )}
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={pending}
        className={FORM_SECONDARY_BUTTON_CLASSES}
      >
        Cancel
      </button>
    </div>
  );
}
