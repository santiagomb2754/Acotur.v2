'use client';
import { useEffect, useState } from 'react';

export default function HistorialPage() {
  const [historial, setHistorial] = useState([]);

  useEffect(() => {
    fetch('/api/historial')
      .then(res => res.json())
      .then(data => setHistorial(data));
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
          {historial.length === 0 ? (
            <div className="bg-white p-10 rounded-lg shadow text-center text-gray-500">
                <p>📭 No hay votaciones registradas en el historial.</p>
            </div>
          ) : null}
          
          {historial.map(item => (
            <div key={item.id} className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-blue-500">
              <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-bold text-gray-800">{item.pregunta}</h3>
                  <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded">ID: {item.id}</span>
              </div>
              
              <div className="space-y-4">
                {Object.entries(item.resultados).map(([opcion, valor]) => {
                   const porcentaje = item.total > 0 ? (valor / item.total) * 100 : 0;
                   return (
                     <div key={opcion}>
                       <div className="flex justify-between text-sm mb-1 font-medium text-gray-700">
                         <span>{opcion}</span>
                         <span>{valor.toFixed(2)} <span className="text-gray-400 text-xs ml-1">({porcentaje.toFixed(1)}%)</span></span>
                       </div>
                       <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                         <div className="h-full bg-blue-600 rounded-full" style={{ width: `${porcentaje}%` }}></div>
                       </div>
                     </div>
                   )
                })}
              </div>
              
              <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
                  <p className="text-xs font-bold text-gray-500">Total Coeficiente Participante: {item.total.toFixed(4)}</p>
              </div>
            </div>
          ))}
    </div>
  );
}