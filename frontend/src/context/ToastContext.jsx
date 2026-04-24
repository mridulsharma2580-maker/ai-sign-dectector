import { createContext, useContext } from 'react'
import { toast as sonnerToast } from 'sonner'
import { Toaster } from '@/components/ui/sonner'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const toastWrapper = {
    success: (msg) => sonnerToast.success(msg),
    error: (msg) => sonnerToast.error(msg),
    info: (msg) => sonnerToast.info(msg),
  }

  return (
    <ToastContext.Provider value={toastWrapper}>
      {children}
      <Toaster position="bottom-right" richColors />
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
