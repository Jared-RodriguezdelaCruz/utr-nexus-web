import { useEffect, useState } from 'react'
import { updateComputer } from '../services/labService'
import { COMPUTER_STATUS, PERIPHERALS, STATUS_LABELS } from '../utils/constants'
import { getErrorMessage } from '../utils/httpErrors'

// === estatus que la API deja poner a mano, OCUPADA solo cambia al asignar o liberar ===
const EDITABLE_STATUS = [COMPUTER_STATUS.DISPONIBLE, COMPUTER_STATUS.MANTENIMIENTO]

// === editar PC del ADMIN: LabsGridPage lo abre desde la tarjeta y onSaved recarga el mapa ===
export default function EditComputerModal({ computer, labOptions, onClose, onSaved }) {
  // === estados: el form con los datos actuales de la PC, si está cargando y el error ===
  const [form, setForm] = useState({
    numeroInventario: computer.numeroInventario,
    laboratorio: computer.laboratorio,
    especificaciones: computer.especificaciones,
    perifericosIncluidos: computer.perifericosIncluidos || [],
    estatus: computer.estatus,
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const isOccupied = computer.estatus === COMPUTER_STATUS.OCUPADA

  // === con Esc se cierra el modal, menos mientras se guarda ===
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)

    // === limpieza: quitamos el listener al cerrar el modal ===
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isLoading, onClose])

  // === se llama cada vez que el usuario escribe o elige un laboratorio o estatus ===
  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  // === marca o desmarca un periférico de la lista ===
  const handlePeripheralToggle = (peripheral) => {
    const isSelected = form.perifericosIncluidos.includes(peripheral)
    const perifericosIncluidos = isSelected
      ? form.perifericosIncluidos.filter((item) => item !== peripheral)
      : [...form.perifericosIncluidos, peripheral]
    setForm({ ...form, perifericosIncluidos })
  }

  // === clic en el fondo oscuro: cerramos, pero no si el clic fue dentro de la tarjeta ===
  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !isLoading) onClose()
  }

  // === se ejecuta al presionar "Guardar cambios" ===
  const handleSubmit = async (event) => {
    // === evitamos que el navegador recargue la página ===
    event.preventDefault()
    setError('')

    // === sin inventario, laboratorio o especificaciones no mandamos nada ===
    if (!form.numeroInventario.trim() || !form.laboratorio || !form.especificaciones.trim()) {
      setError('Llena el número de inventario, el laboratorio y las especificaciones.')
      return
    }

    // === mientras isLoading esté en true el botón queda deshabilitado ===
    setIsLoading(true)
    try {
      // === llamada a la API, si la PC está ocupada no mandamos estatus ===
      await updateComputer(computer.id, {
        numeroInventario: form.numeroInventario.trim(),
        laboratorio: form.laboratorio,
        especificaciones: form.especificaciones.trim(),
        perifericosIncluidos: form.perifericosIncluidos,
        estatus: isOccupied ? undefined : form.estatus,
      })
      onSaved()
    } catch (requestError) {
      // === por ejemplo un 409 si ese número de inventario ya lo tiene otra PC ===
      setError(getErrorMessage(requestError))
    } finally {
      // === pase lo que pase quitamos el estado de carga ===
      setIsLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="edit-title">
        <h2 id="edit-title" className="modal-title">Editar equipo</h2>
        <p className="modal-subtitle">{computer.numeroInventario} · {computer.laboratorio}</p>

        {/* === noValidate porque la validación la hacemos nosotros en handleSubmit === */}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {error && (
            <div className="auth-form-error" role="alert">
              <span aria-hidden="true">!</span>
              <p>{error}</p>
            </div>
          )}

          <label htmlFor="edit-inventario">Número de inventario</label>
          <input
            id="edit-inventario"
            name="numeroInventario"
            value={form.numeroInventario}
            onChange={handleChange}
            placeholder="UTR-PC-13"
            aria-describedby="edit-inventario-hint"
          />
          <p id="edit-inventario-hint" className="auth-form-hint">Identificador único del equipo.</p>

          <label htmlFor="edit-laboratorio">Laboratorio</label>
          <select id="edit-laboratorio" name="laboratorio" value={form.laboratorio} onChange={handleChange}>
            {labOptions.map((labName) => (
              <option key={labName} value={labName}>{labName}</option>
            ))}
          </select>

          <label htmlFor="edit-especificaciones">Especificaciones</label>
          <input
            id="edit-especificaciones"
            name="especificaciones"
            value={form.especificaciones}
            onChange={handleChange}
            placeholder="Core i7, 16GB RAM"
            aria-describedby="edit-especificaciones-hint"
          />
          <p id="edit-especificaciones-hint" className="auth-form-hint">Procesador y memoria en un solo campo.</p>

          {/* === chips de periféricos, los marcados se pintan en rojo === */}
          <p id="edit-perifericos-label" className="modal-label">Periféricos incluidos</p>
          <div className="admin-chips" role="group" aria-labelledby="edit-perifericos-label">
            {PERIPHERALS.map((peripheral) => {
              const isSelected = form.perifericosIncluidos.includes(peripheral)
              return (
                <button
                  key={peripheral}
                  type="button"
                  aria-pressed={isSelected}
                  className={isSelected ? 'admin-chip admin-chip-active' : 'admin-chip'}
                  onClick={() => handlePeripheralToggle(peripheral)}
                >
                  <span aria-hidden="true">{isSelected ? '✓' : '+'}</span>
                  {peripheral}
                </button>
              )
            })}
          </div>

          {/* === con la PC ocupada no se puede cambiar el estatus, primero hay que liberarla === */}
          {isOccupied ? (
            <>
              <p className="modal-label">Estatus</p>
              <p className="auth-form-hint">
                {STATUS_LABELS[COMPUTER_STATUS.OCUPADA]}. Libera el equipo para cambiar su estatus.
              </p>
            </>
          ) : (
            <>
              <label htmlFor="edit-estatus">Estatus</label>
              <select id="edit-estatus" name="estatus" value={form.estatus} onChange={handleChange}>
                {EDITABLE_STATUS.map((status) => (
                  <option key={status} value={status}>{STATUS_LABELS[status]}</option>
                ))}
              </select>
            </>
          )}

          {/* === mientras carga el botón se deshabilita y muestra el spinner === */}
          <button className="auth-form-submit" type="submit" disabled={isLoading}>
            {isLoading && <span className="auth-spinner" aria-hidden="true" />}
            <span>{isLoading ? 'Guardando cambios' : 'Guardar cambios'}</span>
          </button>
          <button className="modal-cancel" type="button" onClick={onClose} disabled={isLoading}>
            Cancelar
          </button>
        </form>
      </section>
    </div>
  )
}
