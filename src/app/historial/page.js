'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

// Importamos el botón de descarga dinámicamente para evitar errores de servidor
const BotonDescargaPDF = dynamic(() => import('@/components/BotonDescargaPDF'), {
  ssr: false,
  loading: () => <span className="text-xs text-gray-400">...</span>
});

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
         <div className="flex justify-between items-start gap-4">
             <h3 className="text-xl font-bold text-gray-800 mb-3 flex-1">{item.pregunta}</h3>
             
             {/* BOTÓN DESCARGA INDIVIDUAL */}
             <div className="shrink-0">
                 <BotonDescargaPDF historial={[item]} label="Descargar Acta" />
             </div>
         </div>
         
         <div className="flex flex-wrap justify-between items-end gap-4">
           <div className="text-xs text-gray-500 space-y-1">
              <div className="flex items-center gap-2">
                 <span>🗓️ Inicio: <b>{formatDate(item.fecha)}</b></span>
              </div>
              {item.fecha_cierre && (
                 <div className="flex items-center gap-2 text-red-500">
                    <span>🏁 Cierre: <b>{formatDate(item.fecha_cierre)}</b></span>
                 </div>
              )}
           </div>
           
           <div className="flex gap-3">
              <div className="text-center px-3 py-1 bg-white rounded border border-gray-200 shadow-sm">
                  <span className="block text-[10px] text-gray-400 font-bold uppercase">Quórum Inicio</span>
                  <span className="font-mono font-bold text-blue-600">{parseFloat(item.quorum_inicio || 0).toFixed(2)}%</span>
              </div>
              <div className="text-center px-3 py-1 bg-white rounded border border-gray-200 shadow-sm">
                  <span className="block text-[10px] text-gray-400 font-bold uppercase">Quórum Final</span>
                  <span className="font-mono font-bold text-gray-700">{parseFloat(item.quorum_fin || 0).toFixed(2)}%</span>
              </div>
           </div>
         </div>
      </div>

      {/* RESULTADOS */}
      <div className="p-2">
         <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b">
               <tr>
                  <th className="px-6 py-3 font-bold w-1/2">Respuesta</th>
                  <th className="px-6 py-3 font-bold text-center">Votos (Coef)</th>
                  <th className="px-6 py-3 font-bold text-right">% Total</th>
               </tr>
            </thead>
            <tbody>
               {Object.entries(resultados).map(([opcion, valor]) => {
                  const porcentaje = item.total > 0 ? (valor / item.total) * 100 : 0;
                  const isWinner = opcion === winner && item.total > 0;
                  return (
                     <tr key={opcion} className="bg-white border-b hover:bg-gray-50">
                        <td className="px-6 py-4 align-middle">
                           <div className="flex items-center gap-2 font-medium text-gray-900 mb-1">
                              {opcion}
                              {isWinner && <span className="text-[10px] bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full border border-yellow-200">👑 Ganador</span>}
                           </div>
                           <div className="w-full bg-gray-200 rounded-full h-2.5 mt-1 border border-gray-300">
                              <div className={`h-2.5 rounded-full ${isWinner ? 'bg-green-500' : 'bg-gray-400'}`} style={{ width: `${porcentaje}%` }}></div>
                           </div>
                        </td>
                        <td className="px-6 py-4 text-center font-mono text-gray-700 font-bold">{valor.toFixed(2)}</td>
                        <td className="px-6 py-4 text-right font-mono text-gray-700">{porcentaje.toFixed(2)}%</td>
                     </tr>
                  );
               })}
               <tr className="bg-gray-100 font-bold text-gray-900">
                   <td className="px-6 py-3 text-right">TOTAL</td>
                   <td className="px-6 py-3 text-center">{item.total.toFixed(2)}</td>
                   <td className="px-6 py-3 text-right">100%</td>
               </tr>
            </tbody>
         </table>
      </div>

      {/* DETALLES */}
      <div className="bg-gray-50 px-4 py-3 border-t border-gray-200 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-[10px] text-gray-400">ID Votación: #{item.id}</div>
          <button 
            onClick={() => setMostrarDetalles(!mostrarDetalles)}
            className={`text-sm font-medium px-4 py-2 rounded-md transition-colors flex items-center gap-2 border ${mostrarDetalles ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100'}`}
          >
            {mostrarDetalles ? '📂 Ocultar Auditoría' : '🔍 Ver Auditoría de Votos'}
          </button>
      </div>

      {mostrarDetalles && (
        <div className="border-t border-gray-200 bg-slate-50 p-4 animation-fade-in">
            <h4 className="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">🗳️ Registro Individual de Votos</h4>
            <div className="overflow-x-auto rounded-lg border border-gray-300 shadow-inner">
                <table className="w-full text-xs text-left bg-white">
                    <thead className="bg-slate-200 text-slate-700 uppercase font-bold">
                        <tr>
                            <th className="px-4 py-2 border-b">Usuario / Representante</th>
                            <th className="px-4 py-2 border-b">Empresa</th>
                            <th className="px-4 py-2 border-b text-center">Decisión</th>
                            <th className="px-4 py-2 border-b text-right">Coeficiente</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {item.detalles && item.detalles.length > 0 ? (
                            item.detalles.map((voto, idx) => (
                                <tr key={idx} className="hover:bg-blue-50 transition-colors">
                                    <td className="px-4 py-2 font-medium text-gray-800">{voto.nombre || <span className="italic text-gray-400">Sin nombre</span>}</td>
                                    <td className="px-4 py-2 text-gray-600">{voto.nombre_empresa || '-'}</td>
                                    <td className="px-4 py-2 text-center"><span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-700 border border-gray-200">{voto.respuesta}</span></td>
                                    <td className="px-4 py-2 text-right font-mono text-slate-600">{parseFloat(voto.coeficiente).toFixed(2)}</td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="4" className="px-4 py-4 text-center text-gray-400 italic">No hay detalles disponibles.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
      )}
    </div>
  );
}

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
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      <div className="flex flex-col md:flex-row items-center justify-between border-b pb-4 mt-6 gap-4">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
            📜 Historial de Decisiones 
            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">{historial.length}</span>
        </h1>
        {/* BOTÓN DESCARGA GLOBAL (Opcional, si quieres descargar todo) */}
        {isClient && historial.length > 0 && (
           <BotonDescargaPDF historial={historial} label="Descargar Informe Completo" />
        )}
      </div>

      {historial.length === 0 ? (
        <div className="bg-white p-16 rounded-xl shadow-sm border border-gray-200 text-center">
            <p className="text-gray-500 text-lg">No hay registros de votaciones anteriores.</p>
        </div>
      ) : null}  

      {historial.map(item => (
         <TarjetaVotacion key={item.id} item={item} formatDate={formatDate} />
      ))}
    </div>
  );
}