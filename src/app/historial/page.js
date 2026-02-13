'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const BotonDescargaPDF = dynamic(() => import('@/components/BotonDescargaPDF'), {
  ssr: false,
  loading: () => <span className="text-xs text-gray-400">Cargando PDF...</span>
});

// Componente individual de tarjeta
function TarjetaVotacion({ item, formatDate }) {
  const [mostrarDetalles, setMostrarDetalles] = useState(false);
  
  const resultados = item.resultados || {};
  let maxVal = -1;
  let winner = '';
  
  Object.entries(resultados).forEach(([op, val]) => {
    if(val > maxVal) { maxVal = val; winner = op; }
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-8 transition-all hover:shadow-md">
      {/* CABECERA */}
      <div className="bg-gray-50 p-6 border-b border-gray-200">
         <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-4">
             <h3 className="text-xl font-bold text-gray-800 flex-1">{item.pregunta}</h3>
             {/* BOTÓN INDIVIDUAL */}
             <div className="shrink-0">
                 <BotonDescargaPDF historial={[item]} label="Descargar Acta Individual" />
             </div>
         </div>
         
         <div className="flex flex-wrap justify-between items-end gap-4 text-xs text-gray-500">
           <div className="space-y-1">
              <p>🗓️ Inicio: <b>{formatDate(item.fecha)}</b></p>
              {item.fecha_cierre && <p className="text-red-500">🏁 Cierre: <b>{formatDate(item.fecha_cierre)}</b></p>}
           </div>
           <div className="flex gap-3">
              <div className="text-center px-3 py-1 bg-white border rounded shadow-sm">
                  <span className="block text-[10px] font-bold uppercase text-gray-400">Inicio</span>
                  <span className="font-mono font-bold text-blue-600">{parseFloat(item.quorum_inicio || 0).toFixed(2)}%</span>
              </div>
              <div className="text-center px-3 py-1 bg-white border rounded shadow-sm">
                  <span className="block text-[10px] font-bold uppercase text-gray-400">Final</span>
                  <span className="font-mono font-bold text-gray-700">{parseFloat(item.quorum_fin || 0).toFixed(2)}%</span>
              </div>
           </div>
         </div>
      </div>

      {/* RESULTADOS RESUMIDOS */}
      <div className="p-4">
         <table className="w-full text-sm text-left border-collapse">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b">
               <tr>
                  <th className="px-4 py-2 w-1/2">Opción</th>
                  <th className="px-4 py-2 text-center">Votos</th>
                  <th className="px-4 py-2 text-right">%</th>
               </tr>
            </thead>
            <tbody>
               {Object.entries(resultados).map(([opcion, valor]) => {
                  const porcentaje = item.total > 0 ? (valor / item.total) * 100 : 0;
                  const isWinner = opcion === winner && item.total > 0;
                  return (
                     <tr key={opcion} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="px-4 py-3">
                           <div className="flex items-center gap-2 font-medium text-gray-900">
                              {opcion}
                              {isWinner && <span className="text-[10px] bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full border border-yellow-200">👑</span>}
                           </div>
                           <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                              <div className={`h-1.5 rounded-full ${isWinner ? 'bg-green-500' : 'bg-gray-400'}`} style={{ width: `${porcentaje}%` }}></div>
                           </div>
                        </td>
                        <td className="px-4 py-3 text-center font-mono">{valor.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right font-mono text-gray-500">{porcentaje.toFixed(2)}%</td>
                     </tr>
                  );
               })}
            </tbody>
         </table>
      </div>

      {/* BOTÓN MOSTRAR DETALLES */}
      <div className="bg-gray-50 px-4 py-2 border-t border-gray-200 text-center">
          <button 
            onClick={() => setMostrarDetalles(!mostrarDetalles)}
            className="text-xs font-bold text-blue-600 hover:text-blue-800 uppercase tracking-wide py-2 w-full"
          >
            {mostrarDetalles ? 'Ocultar Auditoría' : 'Ver Auditoría Completa'}
          </button>
      </div>

      {/* TABLA DETALLES (AUDITORÍA WEB) */}
      {mostrarDetalles && (
        <div className="border-t border-gray-200 bg-slate-50 p-4">
            <div className="overflow-x-auto max-h-96 overflow-y-auto rounded border border-gray-300">
                <table className="w-full text-xs text-left bg-white">
                    <thead className="bg-slate-200 text-slate-700 font-bold sticky top-0">
                        <tr>
                            <th className="px-3 py-2">Usuario</th>
                            <th className="px-3 py-2">Empresa</th>
                            <th className="px-3 py-2 text-center">Voto</th>
                            <th className="px-3 py-2 text-right">Coef.</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {item.detalles && item.detalles.map((voto, idx) => (
                            <tr key={idx} className="hover:bg-blue-50">
                                <td className="px-3 py-2 truncate max-w-[150px]" title={voto.nombre}>{voto.nombre || 'Anonimo'}</td>
                                <td className="px-3 py-2 truncate max-w-[150px]" title={voto.nombre_empresa}>{voto.nombre_empresa || '-'}</td>
                                <td className="px-3 py-2 text-center font-bold">{voto.respuesta}</td>
                                <td className="px-3 py-2 text-right font-mono">{parseFloat(voto.coeficiente).toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      )}
    </div>
  );
}

// PÁGINA PRINCIPAL
export default function HistorialPage() {
  const [historial, setHistorial] = useState([]);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    fetch('/api/historial')
      .then(res => res.json())
      .then(data => { if(Array.isArray(data)) setHistorial(data); })
      .catch(err => console.error(err));
    setIsClient(true);
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20 p-4">
      <div className="flex flex-col md:flex-row items-center justify-between border-b pb-4 gap-4">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            📜 Historial de Votos
            <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full text-xs align-top">{historial.length}</span>
        </h1>
        {/* BOTÓN GENERAL */}
        {isClient && historial.length > 0 && (
           <BotonDescargaPDF historial={historial} label="Descargar Informe Completo (Todo)" />
        )}
      </div>

      {historial.length === 0 ? (
        <div className="bg-white p-10 rounded-xl shadow-sm border border-gray-200 text-center">
            <p className="text-gray-400">No hay votaciones finalizadas aún.</p>
        </div>
      ) : (
        historial.map(item => (
           <TarjetaVotacion key={item.id} item={item} formatDate={formatDate} />
        ))
      )}
    </div>
  );
}