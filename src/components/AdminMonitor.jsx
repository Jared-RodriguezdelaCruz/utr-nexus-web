import { useState } from 'react'
import ForceReleaseDialog from './ForceReleaseDialog'

// === C4 monitor: las sesiones activas de todos y la liberación forzada, onReleased recarga el panel ===
// === isLoadingList es la carga de la lista que hace el panel ===
export default function AdminMonitor({ assignments, isLoadingList, onReleased }) {
  // === estados: la asignación del diálogo ===
  const [selectedAssignment, setSelectedAssignment] = useState(null)

  // === "Liberación forzada" abre el diálogo de confirmación con esa asignación ===
  const handleSelect = (assignment) => {
    setSelectedAssignment(assignment)
  }

  // === Cancelar, Esc o clic en el fondo cierran el diálogo ===
  const handleCloseDialog = () => {
    setSelectedAssignment(null)
  }

  // === ya liberada: cerramos el diálogo y el panel recarga ===
  const handleReleased = () => {
    setSelectedAssignment(null)
    onReleased()
  }

  // === cargando, sin sesiones activas o la tabla ===
  let content
  if (isLoadingList) {
    content = <p className="admin-empty" role="status">Cargando asignaciones...</p>
  } else if (assignments.length === 0) {
    content = <p className="admin-empty">No hay sesiones activas.</p>
  } else {
    content = (
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">PC</th>
              <th scope="col">Laboratorio</th>
              <th scope="col">Usuario</th>
              <th scope="col">Acción</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((assignment) => (
              <tr key={assignment.assignmentId}>
                <td className="admin-table-pc">{assignment.pc}</td>
                <td>{assignment.laboratorio}</td>
                <td>{assignment.usuario}</td>
                <td>
                  <button
                    type="button"
                    className="admin-release-button"
                    aria-label={`Liberación forzada de ${assignment.pc}`}
                    onClick={() => handleSelect(assignment)}
                  >
                    Liberación forzada
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <section className="admin-panel" aria-labelledby="monitor-title">
      <h2 id="monitor-title" className="admin-panel-title">Monitor de asignaciones</h2>
      {content}

      {/* === diálogo de confirmación, solo se pinta con una asignación elegida === */}
      {selectedAssignment && (
        <ForceReleaseDialog
          assignment={selectedAssignment}
          onClose={handleCloseDialog}
          onReleased={handleReleased}
        />
      )}
    </section>
  )
}
