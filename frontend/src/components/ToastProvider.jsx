import { useCallback, useState } from 'react';
import { Toast, ToastContainer } from 'react-bootstrap';
import { ToastContext } from '../utils/toastContext';

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, variant = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, variant }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <ToastContainer position="top-end" className="p-3" style={{ zIndex: 1080, position: 'fixed' }}>
        {toasts.map((t) => (
          <Toast
            key={t.id}
            bg={t.variant}
            onClose={() => removeToast(t.id)}
            delay={3500}
            autohide
          >
            <Toast.Body className="text-white fw-semibold d-flex justify-content-between align-items-center gap-3">
              <span>{t.message}</span>
              <button
                type="button"
                className="btn-close btn-close-white btn-sm"
                aria-label="Close"
                onClick={() => removeToast(t.id)}
              />
            </Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </ToastContext.Provider>
  );
}
