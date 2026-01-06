'use client';
import { useEffect, useState } from 'react';

export default function OrdenDiaPage() {
  const [puntos, setPuntos] = useState([]);
  const [nuevoPunto, setNuevoPunto] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    // 1. Identificar usuario
    const u = JSON.parse(localStorage.getItem('usuario_asamblea'));
    setUser(u);
    // 2. Cargar datos
    fetchOrden();
  }, []);

  const fetchOrden = () => {
    fetch('/api/orden')
      .then(res => res.json())
      .then(data => setPuntos(data));
  };

  const agregarPunto = async (e) => {
    e.preventDefault();
    if (!nuevoPunto.trim()) return;
    await fetch('/api/orden', {
      method: 'POST',
      body: JSON.stringify({ descripcion: nuevoPunto })
    });
    setNuevoPunto('');
    fetchOrden();
  };

  const toggleCompletado = async (id, estadoActual) => {
    // Solo admin puede marcar como completado
    if (!isAdmin) return;
    await fetch('/api/orden', {
      method: 'PUT',
      body: JSON.stringify({ id, completado: !estadoActual })
    });
    fetchOrden();
  };

  const eliminarPunto = async (id) => {
    if (!confirm('¿Eliminar este punto?')) return;
    await fetch('/api/orden', {
      method: 'DELETE',
      body: JSON.stringify({ id })
    });
    fetchOrden();
  };

  if (!user) return <div className="p-8">Cargando...</div>;
  const isAdmin = user.rol === 'Admin' || user.rol === 'admin';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* CABECERA */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">📅 Orden del Día</h1>
        <p className="text-gray-500">Agenda oficial de la asamblea.</p>
      </div>

      {/* FORMULARIO (SOLO ADMIN) */}
      {isAdmin && (
        <form onSubmit={agregarPunto} className="flex gap-2 bg-white p-4 rounded-lg shadow-sm">
          <input 
            type="text" 
            className="flex-1 border border-gray-300 rounded px-4 py-2"
            placeholder="Ej: 1. Verificación del Quórum..."
            value={nuevoPunto}
            onChange={(e) => setNuevoPunto(e.target.value)}
          />
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded font-bold hover:bg-blue-700">
            Agregar
          </button>
        </form>
      )}

      {/* LISTA DE PUNTOS */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {puntos.length === 0 ? (
          <p className="p-6 text-center text-gray-400">No hay puntos definidos en la agenda.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {puntos.map((punto, index) => (
              <li key={punto.id} className={`p-4 flex items-center justify-between hover:bg-gray-50 transition ${punto.completado ? 'bg-gray-50 opacity-60' : ''}`}>
                
                {/* Lado Izquierdo: Checkbox y Texto */}
                <div className="flex items-center gap-4 flex-1">
                  <div 
                    onClick={() => toggleCompletado(punto.id, punto.completado)}
                    className={`
                      w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer transition-all
                      ${punto.completado ? 'bg-green-500 border-green-500 text-white' : 'bg-white border-gray-300 text-transparent hover:border-blue-400'}
                      ${!isAdmin && 'cursor-default'} 
                    `}
                  >
                    ✓
                  </div>
                  
                  <span className={`text-lg ${punto.completado ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                    {punto.descripcion}
                  </span>
                </div>

                {/* Lado Derecho: Acciones (SOLO ADMIN) */}
                {isAdmin && (
                  <button 
                    onClick={() => eliminarPunto(punto.id)}
                    className="text-red-400 hover:text-red-600 p-2 rounded-full hover:bg-red-50 ml-4"
                    title="Eliminar punto"
                  >
                    🗑️
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}