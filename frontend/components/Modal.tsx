'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  confirmLoading?: boolean
  confirmDestructive?: boolean
  children: React.ReactNode
}

export default function Modal({
  isOpen,
  onClose,
  title,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  onConfirm,
  confirmLoading = false,
  confirmDestructive = false,
  children,
}: ModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center transition-opacity duration-150 ${
        isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Box */}
      <div
        className={`relative w-full max-w-md mx-4 bg-surface border border-zinc-800 rounded-xl p-6 flex flex-col gap-5 transition-transform duration-150 ${
          isOpen ? 'scale-100' : 'scale-95'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-white">{title}</h2>
          <button
            onClick={onClose}
            className="p-1 rounded text-zinc-500 hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div>{children}</div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={confirmLoading}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${
              confirmDestructive
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-white text-black hover:bg-zinc-100'
            }`}
          >
            {confirmLoading ? 'En cours...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
