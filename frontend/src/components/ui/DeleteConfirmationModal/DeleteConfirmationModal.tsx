import { X } from 'lucide-react'
import { Button } from '@/components/ui/Button/Button'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogPopup,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/Dialog/Dialog'
import './DeleteConfirmationModal.scss'

interface DeleteConfirmationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemLabel: string
  entityLabel: string
  onConfirm: () => void
  isPending?: boolean
}

export function DeleteConfirmationModal({
  open,
  onOpenChange,
  itemLabel,
  entityLabel,
  onConfirm,
  isPending = false,
}: DeleteConfirmationModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <div className="delete-confirmation-modal__overlay">
          <DialogPopup className="delete-confirmation-modal__popup">
            <div className="delete-confirmation-modal">
              <div className="delete-confirmation-modal__header">
                <DialogTitle>Confirm Removal</DialogTitle>
                <DialogClose render={
                  <button className="delete-confirmation-modal__close-btn" aria-label="Close">
                    <X size={18} />
                  </button>
                } />
              </div>

              <div className="delete-confirmation-modal__content">
                <p className="delete-confirmation-modal__body">
                  <strong>{itemLabel}</strong>
                  {` will be removed from the ${entityLabel}. Are you sure you want to continue?`}
                </p>
              </div>

              <div className="delete-confirmation-modal__footer">
                <DialogClose render={<Button variant="outline" size="sm">Cancel</Button>} />
                <button
                  className="delete-confirmation-modal__confirm-btn"
                  onClick={onConfirm}
                  disabled={isPending}
                >
                  {isPending ? 'Removing...' : 'Confirm Removal'}
                </button>
              </div>
            </div>
          </DialogPopup>
        </div>
      </DialogPortal>
    </Dialog>
  )
}
