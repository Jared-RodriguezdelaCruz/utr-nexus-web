import { useEffect, useState } from 'react'
import { releaseAssignment } from '../services/labService'
import { getErrorMessage } from '../utils/httpErrors'

// === diálogo de liberación forzada del ADMIN, lo usan el monitor y el mapa ===
export default function ForceReleaseDialog({ assignment, onClose, onReleased }) {
  // === estados: si se está liberando y el error ===
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // === con Esc se cierra el diálogo, menos mientras se libera ===
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)

    // === limpieza: quitamos el listener al cerrar el diálogo ===
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isLoading, onClose])

  // === Cancelar o clic en el fondo cierran el diálogo ===
  const handleCloseDialog = () => {
    if (!isLoading) onClose()
  }

  // === clic en el fondo oscuro: cerramos, pero no si el clic fue dentro de la tarjeta ===
  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) handleCloseDialog()
  }

  // === se ejecuta al confirmar "Liberar equipo" ===
  const handleRelease = async () => {
    setError('')
    // === mientras isLoading esté en true los botones quedan deshabilitados ===
    setIsLoading(true)
    try {
      // === liberación forzada: el ADMIN libera la asignación de otro usuario sin reporte de falla ===
      await releaseAssignment(assignment.assignmentId, { reporteFalla: false, descripcionFalla: '' })
      onReleased()
    } catch (requestError) {
      // === si la API falla mostramos el mensaje dentro del diálogo ===
      setError(getErrorMessage(requestError))
    } finally {
      // === pase lo que pase quitamos el estado de carga ===
      setIsLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <section
        className="modal-card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="release-title"
        aria-describedby="release-text"
      >
        <h2 id="release-title" className="modal-title">¿Liberar este equipo?</h2>
        <p className="admin-dialog-pc">{assignment.pc} · {assignment.laboratorio}</p>
        <p className="admin-dialog-text">Usuario: {assignment.usuario}</p>
        <p id="release-text" className="admin-dialog-text">
          Esta acción finalizará la asignación del usuario. Confirma que deseas continuar.
        </p>

        {error && (
          <div className="auth-form-error admin-dialog-error" role="alert">
            <span aria-hidden="true">!</span>
            <p>{error}</p>
          </div>
        )}

        <div className="error-actions">
          <button
            type="button"
            className="error-button error-button-secondary"
            onClick={handleCloseDialog}
            disabled={isLoading}
          >
            Cancelar
          </button>
          {/* === mientras libera el botón se deshabilita y muestra el spinner === */}
          <button type="button" className="error-button" onClick={handleRelease} disabled={isLoading} autoFocus>
            {isLoading && <span className="auth-spinner" aria-hidden="true" />}
            {isLoading ? 'Liberando' : 'Liberar equipo'}
          </button>
        </div>
      </section>
    </div>
  )
}
