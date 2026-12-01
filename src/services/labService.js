import apiClient from './apiClient'

// === el contrato no tiene endpoint de laboratorios, sacamos los nombres de todas las PCs, por ejemplo ['Lab-A', 'Lab-B', 'Redes'] ===
export async function getLabs() {
  const { data } = await apiClient.get('/labs/computers')
  const labNames = data.map((computer) => computer.laboratorio)
  // === quitamos los repetidos y los ordenamos ===
  return labNames.filter((labName, index) => labNames.indexOf(labName) === index).sort()
}

// === pide las PCs de un laboratorio, si estatus va vacío axios no lo manda y llegan todas ===
export async function getComputers({ laboratorio, estatus }) {
  const { data } = await apiClient.get('/labs/computers', {
    params: { laboratorio, estatus: estatus || undefined },
  })
  return data
}

// === solo ADMIN: da de alta una PC, regresa algo como { id, numeroInventario, estatus: 'DISPONIBLE' } ===
export async function createComputer({ numeroInventario, laboratorio, especificaciones, perifericosIncluidos }) {
  const { data } = await apiClient.post('/labs/computers', {
    numeroInventario,
    laboratorio,
    especificaciones,
    perifericosIncluidos,
  })
  return data
}

// === solo ADMIN: edita una PC, extra del Swagger fuera del contrato, regresa { message, computer } ===
export async function updateComputer(id, { numeroInventario, laboratorio, especificaciones, perifericosIncluidos, estatus }) {
  const { data } = await apiClient.patch(`/labs/computers/${id}`, {
    numeroInventario,
    laboratorio,
    especificaciones,
    perifericosIncluidos,
    estatus,
  })
  return data
}

// === solo ADMIN: da de alta un periférico (proyector, cable HDMI o switch) ===
export async function createEquipment({ tipo, numeroSerie, laboratorio }) {
  const { data } = await apiClient.post('/labs/equipment', { tipo, numeroSerie, laboratorio })
  return data
}

// === aparta una PC para el usuario, regresa algo como { assignmentId, estatus: 'ASIGNADA', inicio } ===
export async function assignComputer({ computerId, userId, materia, horasUso }) {
  const { data } = await apiClient.post('/labs/assignments', { computerId, userId, materia, horasUso })
  return data
}

// === pide las asignaciones con ese estatus, por ejemplo [{ assignmentId, pc, laboratorio, userId, estatus: 'ASIGNADA' }] ===
export async function getAssignments({ estatus }) {
  const { data } = await apiClient.get('/labs/assignments', {
    params: { estatus: estatus || undefined },
  })
  return data
}

// === libera la PC, con reporteFalla en true la API la pasa a MANTENIMIENTO ===
export async function releaseAssignment(id, { reporteFalla, descripcionFalla }) {
  const { data } = await apiClient.patch(`/labs/assignments/${id}/release`, { reporteFalla, descripcionFalla })
  return data
}
