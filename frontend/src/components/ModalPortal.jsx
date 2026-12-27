import React from 'react'
import { createPortal } from 'react-dom'

export function ModalPortal({ children, onClose }) {
  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose()
      }}
    >
      {children}
    </div>,
    document.body,
  )
}
