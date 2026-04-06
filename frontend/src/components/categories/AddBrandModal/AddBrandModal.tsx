import { X } from 'lucide-react'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogPopup,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/Dialog/Dialog'
import '../CategoryModal.scss'

interface AddBrandModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AddBrandModal({ open, onOpenChange }: AddBrandModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <div className="category-modal__overlay">
          <DialogPopup className="category-modal__popup">
            <div className="category-modal">
              <div className="category-modal__header">
                <DialogTitle className="category-modal__title">Add Brand</DialogTitle>
                <DialogClose render={
                  <button className="category-modal__close-btn" aria-label="Close">
                    <X size={18} />
                  </button>
                } />
              </div>
              <div className="category-modal__content">
                Coming soon
              </div>
            </div>
          </DialogPopup>
        </div>
      </DialogPortal>
    </Dialog>
  )
}
