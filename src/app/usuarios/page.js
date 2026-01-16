'use client';
import { useEffect, useState } from 'react';

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);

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
    fetchUsuarios();
  }, []);

  const fetchUsuarios = () => {
    fetch('/api/usuarios')
      .then(res => res.json())
      .then(data => setUsuarios(data));
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({ 
      nombre: '', 
      nombre_empresa: '',
      nit: '',
      email: '', 
      password: '', 
      coeficiente: '1.00', 
      rol: 'User',
      id_representante: '' 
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
        fetchUsuarios();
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

  // --- LÓGICA DE PODERES ---
  const getPoderesRecibidos = (userId) => {
    return usuarios.filter(u => u.id_representante === userId);
  };

  const calculateTotalCoeficiente = (user) => {
    const representados = getPoderesRecibidos(user.id);
    const sumaPoderes = representados.reduce((acc, curr) => acc + parseFloat(curr.coeficiente || 0), 0);
    return (parseFloat(user.coeficiente || 0) + sumaPoderes).toFixed(2);
  };

  return (
    <div className="max-w-7xl mx-auto p-4">
      
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Gestión de Usuarios y Poderes</h1>
        <button 
          onClick={handleOpenCreate}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 shadow-md transition-all"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          Crear Usuario
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-100 text-gray-600 uppercase text-xs font-bold">
            <tr>
              <th className="p-4">Usuario / Empresa</th>
              <th className="p-4">NIT</th>
              <th className="p-4">Email</th>
              <th className="p-4">Coeficiente Base</th>
              <th className="p-4 bg-blue-50 text-blue-800 border-l border-blue-100">Poder Total</th>
              <th className="p-4">Rol</th>
              <th className="p-4 text-center">Estado</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {usuarios.map(u => {
              const representados = getPoderesRecibidos(u.id);
              const tienePoderes = representados.length > 0;
              const daPoderA = usuarios.find(rep => rep.id === u.id_representante);

              return (
                <tr key={u.id} className="hover:bg-gray-50 transition">
                  <td className="p-4">
                    <div className="font-bold text-gray-900">{u.nombre}</div>
                    {u.nombre_empresa && (
                        <div className="text-xs text-gray-500 font-medium">{u.nombre_empresa}</div>
                    )}
                    {daPoderA && (
                      <div className="text-xs text-orange-600 font-semibold mt-1">
                        ↳ Poder cedido a: {daPoderA.nombre}
                      </div>
                    )}
                  </td>
                  
                  <td className="p-4 text-gray-600 font-mono text-xs">
                    {u.nit || '-'}
                  </td>

                  <td className="p-4 text-gray-600">{u.email}</td>
                  
                  <td className="p-4 text-gray-600 font-mono">
                    {parseFloat(u.coeficiente).toFixed(2)}
                  </td>
                  
                  <td className="p-4 bg-blue-50/50 border-l border-blue-100">
                    <div className="font-bold text-blue-700 font-mono text-base">
                      {calculateTotalCoeficiente(u)}
                    </div>
                    {tienePoderes && (
                      <div className="text-xs text-gray-500 mt-1">
                        Recibe de: {representados.map(r => r.nombre.split(' ')[0]).join(', ')}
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
                  <td className="p-4 text-right flex justify-end gap-2">
                    <button onClick={() => handleEdit(u)} className="text-blue-500 hover:bg-blue-50 p-2 rounded-full transition">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button onClick={() => handleDelete(u.id, u.nombre)} className="text-red-500 hover:bg-red-50 p-2 rounded-full transition">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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
                <input type="text" name="nombre" required value={formData.nombre} onChange={handleChange} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Empresa</label>
                <input type="text" name="nombre_empresa" value={formData.nombre_empresa} onChange={handleChange} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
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
                  {/* AQUÍ CAMBIÉ PASS POR CONTRASEÑA */}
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
                          {u.nombre}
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