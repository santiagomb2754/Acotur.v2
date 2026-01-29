'use client';
import { useEffect, useState, useRef } from 'react';
import * as XLSX from 'xlsx';

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const fileInputRef = useRef(null);

  // Estado para forzar actualización del cronómetro CADA SEGUNDO en la UI
  const [tick, setTick] = useState(0);

  const [formData, setFormData] = useState({
    nombre: '',
    nombre_empresa: '',
    nit: '',
    email: '',
    password: '',
    coeficiente: '1.00',
    rol: 'User',
    id_representante: ''
  });

  useEffect(() => {
    // 1. Carga inicial
    fetchUsuarios();

    // 2. Actualizamos el "tick" cada segundo para mover el reloj visualmente
    const timerTick = setInterval(() => {
      setTick(t => t + 1);
    }, 1000);

    // 3. CLAVE PARA SINCRONIZACIÓN: 
    // Recargamos los datos de la base de datos cada 2 segundos.
    // Esto asegura que si un usuario hace logout/login, el Admin obtenga 
    // la NUEVA hora de inicio y no siga contando con la vieja.
    const dataPoller = setInterval(() => {
        fetchUsuarios();
    }, 5000);

    return () => {
        clearInterval(timerTick);
        clearInterval(dataPoller);
    };
  }, []);

  const fetchUsuarios = () => {
    fetch('/api/usuarios')
      .then(res => res.json())
      .then(data => setUsuarios(data));
  };
 
  // --- CALCULAR TIEMPO DE SESIÓN (FORMATO CRONÓMETRO HH:MM:SS) ---
  const getSessionDuration = (fechaLogin, estado) => {
    // Si no es Online o no hay fecha, no hay cronómetro
    if (estado !== 'Online' || !fechaLogin) return null;
    
    const start = new Date(fechaLogin).getTime();
    const now = new Date().getTime();
    const diff = now - start;

    // Si la diferencia es negativa (reloj del cliente desajustado), mostramos 00
    if (diff < 0) return "00:00:00";

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    const h = hours < 10 ? "0" + hours : hours;
    const m = minutes < 10 ? "0" + minutes : minutes;
    const s = seconds < 10 ? "0" + seconds : seconds;

    return `${h}:${m}:${s}`;
  };

  // --- CALCULAR USUARIOS ONLINE (EXCLUYENDO ADMINS) ---
  const onlineCount = usuarios.filter(u => u.estado === 'Online' && u.rol !== 'Admin').length;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({ 
      nombre: '', nombre_empresa: '', nit: '', email: '', 
      password: '', coeficiente: '1.00', rol: 'User', id_representante: '' 
    });
    setShowModal(true);
  };

  const handleEdit = (user) => {
    setEditingId(user.id);
    setFormData({
      nombre: user.nombre,
      nombre_empresa: user.nombre_empresa || '',
      nit: user.nit || '',
      email: user.email,
      password: '',
      coeficiente: parseFloat(user.coeficiente).toFixed(2), 
      rol: user.rol,
      id_representante: user.id_representante || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.nombre.trim() && !formData.nombre_empresa.trim()) {
        alert("Debes ingresar al menos un Nombre o un Nombre de Empresa.");
        return;
    }
    setLoading(true);
    const method = editingId ? 'PUT' : 'POST';
    const bodyData = editingId ? { ...formData, id: editingId } : formData;
    try {
      const res = await fetch('/api/usuarios', {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
      if (res.ok) {
        setShowModal(false);
        fetchUsuarios(); // Refrescar lista inmediata
        setEditingId(null);
      } else {
        alert('Error al guardar');
      }
    } catch (error) {
      console.error(error);
    }
    setLoading(false);
  };

  const handleDelete = async (id, nombre) => {
    if (!confirm(`¿Estás seguro de eliminar a ${nombre}?`)) return;
    try {
      const res = await fetch('/api/usuarios', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (res.ok) fetchUsuarios();
    } catch (error) {
      console.error(error);
    }
  };

  const getPoderesRecibidos = (userId) => {
    return usuarios.filter(u => u.id_representante === userId);
  };
  const calculateTotalCoeficiente = (user) => {
    const representados = getPoderesRecibidos(user.id);
    const sumaPoderes = representados.reduce((acc, curr) => acc + parseFloat(curr.coeficiente || 0), 0);
    return (parseFloat(user.coeficiente || 0) + sumaPoderes).toFixed(2);
  };

  const handleExport = () => {
    const dataToExport = usuarios.map(u => {
      const representante = usuarios.find(r => r.id === u.id_representante);
      return {
        Nombre_Representante: u.nombre,
        Nombre_Empresa: u.nombre_empresa || '',
        NIT: u.nit || '',
        Email: u.email,
        Password: '', 
        Coeficiente: u.coeficiente,
        Rol: u.rol,
        Email_Representante: representante ? representante.email : '' 
      };
    });

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Usuarios");
    XLSX.writeFile(wb, "BaseDatos_Usuarios_Asamblea.xlsx");
  };

  const handleImportClick = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImporting(true);

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        
        const dataImported = XLSX.utils.sheet_to_json(ws);

        if (dataImported.length === 0) {
          alert("El archivo parece estar vacío");
          setImporting(false);
          return;
        }

        const res = await fetch('/api/usuarios/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dataImported)
        });

        const result = await res.json();

        if (res.ok) {
            alert(`Importación exitosa.\nRegistrados: ${result.created}\nOmitidos/Errores: ${result.errors}`);
            fetchUsuarios();
        } else {
            alert(`Error en la importación: ${result.error || 'Desconocido'}`);
        }

      } catch (error) {
        console.error("Error leyendo el archivo", error);
        alert("Error procesando el archivo Excel. Asegúrate de usar el formato correcto.");
      }
      setImporting(false);
      e.target.value = ''; 
    };
    reader.readAsBinaryString(file);
  };


  return (
    <div className="max-w-7xl mx-auto p-4">
      
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept=".xlsx, .xls, .csv" 
        style={{ display: 'none' }} 
      />

      <div className="flex justify-between items-center mb-6">
        
        {/* --- Agrupamos Título + Indicador --- */}
        <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-800">Gestión de Usuarios y Control</h1>
            
            <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-full border border-gray-200 shadow-sm">
                <span className="relative flex h-2.5 w-2.5">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${onlineCount > 0 ? 'bg-green-400' : 'bg-gray-300'}`}></span>
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${onlineCount > 0 ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                </span>
                <span className="text-xs font-semibold text-gray-600">
                   {onlineCount} {onlineCount === 1 ? 'conectado' : 'conectados'}
                </span>
            </div>
        </div>
        
        <div className="flex gap-2">
            <button 
                onClick={handleExport}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 shadow-md transition-all"
                title="Descargar plantilla con usuarios actuales"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Exportar
            </button>

            <button 
                onClick={handleImportClick}
                disabled={importing}
                className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 shadow-md transition-all disabled:opacity-50"
            >
                {importing ? (
                    <span>Cargando...</span>
                ) : (
                    <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        Importar
                    </>
                )}
            </button>

            <button 
                onClick={handleOpenCreate}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 shadow-md transition-all ml-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
                Crear Usuario
            </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-100 text-gray-600 uppercase text-xs font-bold">
            <tr>
              <th className="p-4">Usuario / Empresa</th>
              <th className="p-4">NIT</th>
              <th className="p-4">Email</th>
              <th className="p-4">Poder Total</th>
              <th className="p-4">Rol</th>
              <th className="p-4 text-center">Estado</th>
              <th className="p-4 text-center">Tiempo Activo</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {usuarios.map(u => {
              const representados = getPoderesRecibidos(u.id);
              const tienePoderes = representados.length > 0;
              const daPoderA = usuarios.find(rep => rep.id === u.id_representante);
              
              // Se actualiza cada segundo gracias al estado 'tick' y los datos frescos
              const sessionTime = getSessionDuration(u.ultimo_login, u.estado);
              
              const nombrePrincipal = u.nombre || u.nombre_empresa || 'Sin Nombre';
              const subtitulo = u.nombre && u.nombre_empresa ? u.nombre_empresa : null;

              return (
                <tr key={u.id} className="hover:bg-gray-50 transition">
                  <td className="p-4">
                    <div className="font-bold text-gray-900">{nombrePrincipal}</div>
                    {subtitulo && (
                        <div className="text-xs text-gray-500 font-medium">{subtitulo}</div>
                    )}
                    {daPoderA && (
                      <div className="text-xs text-orange-600 font-semibold mt-1">
                        ↳ Poder cedido a: {daPoderA.nombre || daPoderA.nombre_empresa}
                      </div>
                    )}
                  </td>
                  
                  <td className="p-4 text-gray-600 font-mono text-xs">
                    {u.nit || '-'}
                  </td>
                  <td className="p-4 text-gray-600">{u.email}</td>
                  
                  <td className="p-4 bg-blue-50/50 border-l border-blue-100">
                    <div className="font-bold text-blue-700 font-mono text-base">
                      {calculateTotalCoeficiente(u)}
                    </div>
                    {tienePoderes && (
                      <div className="text-xs text-gray-500 mt-1">
                        Recibe de: {representados.map(r => (r.nombre || r.nombre_empresa).split(' ')[0]).join(', ')}
                      </div>
                    )}
                  </td>

                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-md text-xs font-bold ${u.rol === 'Admin' ? 'bg-purple-100 text-purple-700 border border-purple-200' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>
                      {u.rol}
                    </span>
                  </td>
                  
                  <td className="p-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm ${u.estado === 'Online' ? 'bg-green-500' : 'bg-gray-400'}`}>
                      {u.estado || 'Offline'}
                    </span>
                  </td>

                  <td className="p-4 text-center">
                    {u.estado === 'Online' && sessionTime ? (
                      <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200" title="Horas:Minutos:Segundos">
                        <span className="animate-pulse mr-1">●</span> 
                        <span className="font-mono">{sessionTime}</span>
                      </div>
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </td>

                  <td className="p-4 text-right flex justify-end gap-2">
                    <button onClick={() => handleEdit(u)} className="text-blue-500 hover:bg-blue-50 p-2 rounded-full transition">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                        </svg>
                    </button>
                    <button onClick={() => handleDelete(u.id, u.nombre, u.nombre_empresa)} className="text-red-500 hover:bg-red-50 p-2 rounded-full transition">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">
              {editingId ? 'Editar Usuario' : 'Nuevo Usuario'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Representante</label>
                <input type="text" name="nombre" value={formData.nombre} onChange={handleChange} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Opcional si hay Empresa" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Empresa</label>
                <input type="text" name="nombre_empresa" value={formData.nombre_empresa} onChange={handleChange} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Opcional si hay Nombre" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">NIT</label>
                <input type="text" name="nit" value={formData.nit} onChange={handleChange} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" name="email" required value={formData.email} onChange={handleChange} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña {editingId && <span className="text-xs font-normal">(Opcional)</span>}</label>
                  <input type="text" name="password" required={!editingId} value={formData.password} onChange={handleChange} placeholder={editingId ? "Mantener igual" : ""} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Coeficiente</label>
                  <input type="number" step="0.01" name="coeficiente" required value={formData.coeficiente} onChange={handleChange} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                  <select name="rol" value={formData.rol} onChange={handleChange} className="w-full border rounded-lg px-3 py-2 bg-white">
                    <option value="User">Usuario</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-orange-600 mb-1">Ceder Poder A</label>
                  <select 
                    name="id_representante" 
                    value={formData.id_representante} 
                    onChange={handleChange} 
                    className="w-full border border-orange-200 rounded-lg px-3 py-2 bg-orange-50 focus:ring-orange-500"
                  >
                    <option value="">-- Vota por sí mismo --</option>
                    {usuarios
                      .filter(u => u.id !== editingId)
                      .map(u => (
                        <option key={u.id} value={u.id}>
                          {u.nombre || u.nombre_empresa}
                        </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 shadow-md">
                  {loading ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
} 