import { Button } from '@/components/ui/Button/Button'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/Dialog/Dialog'

interface AddTransactionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AddTransactionModal({ open, onOpenChange }: AddTransactionModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <DialogPopup>
          <DialogTitle>Add Transaction</DialogTitle>
          <DialogDescription>Transaction form coming soon.</DialogDescription>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <DialogClose render={<Button variant="outline" size="sm">Close</Button>} />
          </div>
        </DialogPopup>
      </DialogPortal>
    </Dialog>
  )
}
